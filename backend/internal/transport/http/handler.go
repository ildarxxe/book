package http

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"time"

	"flipbook/internal/processor"
	"flipbook/internal/storage"
)

type Handler struct {
	DB        *sql.DB
	Storage   *storage.Client
	Processor *processor.PDFProcessor
}

func NewHandler(db *sql.DB, stor *storage.Client, proc *processor.PDFProcessor) *Handler {
	return &Handler{
		DB:        db,
		Storage:   stor,
		Processor: proc,
	}
}

func (h *Handler) UploadHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	r.Body = http.MaxBytesReader(w, r.Body, 100<<20)

	file, header, err := r.FormFile("file")
	if err != nil {
		http.Error(w, "Invalid file", http.StatusBadRequest)
		return
	}
	defer file.Close()

	tempFile, err := os.CreateTemp("", "upload-*.pdf")
	if err != nil {
		http.Error(w, "Server error", http.StatusInternalServerError)
		return
	}

	if _, err := io.Copy(tempFile, file); err != nil {
		tempFile.Close()
		os.Remove(tempFile.Name())
		http.Error(w, "Write error", http.StatusInternalServerError)
		return
	}
	tempFile.Close()

	var bookID int
	err = h.DB.QueryRow("INSERT INTO books (title, s3_path, status) VALUES ($1, $2, $3) RETURNING id",
		header.Filename, "", "processing").Scan(&bookID)
	if err != nil {
		os.Remove(tempFile.Name())
		http.Error(w, "DB error: "+err.Error(), http.StatusInternalServerError)
		return
	}

	go h.processBook(bookID, tempFile.Name())

	w.WriteHeader(http.StatusAccepted)
	json.NewEncoder(w).Encode(map[string]interface{}{
		"id":     bookID,
		"status": "processing",
	})
}

func (h *Handler) processBook(bookID int, tempPath string) {
	defer os.Remove(tempPath)

	ctx := context.Background()
	originalPath := fmt.Sprintf("books/%d/original.pdf", bookID)
	err := h.Storage.UploadFile(ctx, originalPath, tempPath, "application/pdf")
	if err != nil {
		log.Printf("Failed to upload original PDF for book %d: %v", bookID, err)
	}

	items, err := h.Processor.ParseTOC(tempPath)
	if err == nil {
		for _, item := range items {
			_, derr := h.DB.Exec("INSERT INTO toc (book_id, title, page_number) VALUES ($1, $2, $3)",
				bookID, item.Title, item.Page)
			if derr != nil {
				log.Printf("Failed to insert TOC item for book %d: %v", bookID, derr)
			}
		}
	} else {
		log.Printf("Failed to parse TOC for book %d: %v", bookID, err)
	}

	pages, err := h.Processor.ExtractPages(tempPath, bookID)
	if err != nil {
		log.Printf("Failed to render pages for book %d: %v", bookID, err)
		h.DB.Exec("UPDATE books SET status = 'error' WHERE id = $1", bookID)
		return
	}

	for i, pagePath := range pages {
		pageName := fmt.Sprintf("books/%d/pages/page_%d.webp", bookID, i+1)
		err := h.Storage.UploadFile(ctx, pageName, pagePath, "image/webp")
		if err != nil {
			log.Printf("Failed to upload page %d for book %d: %v", i+1, bookID, err)
		}
	}

	if len(pages) > 0 {
		os.RemoveAll(filepath.Dir(pages[0]))
	}

	_, err = h.DB.Exec("UPDATE books SET total_pages = $1, status = 'ready' WHERE id = $2", len(pages), bookID)
	if err != nil {
		log.Printf("Failed to update status for book %d: %v", bookID, err)
	}

	log.Printf("Finished processing book %d", bookID)
}

func (h *Handler) GetBookHandler(w http.ResponseWriter, r *http.Request) {
	idStr := r.URL.Query().Get("id")
	if idStr == "" {
		http.Error(w, "Missing ID", http.StatusBadRequest)
		return
	}

	id, err := strconv.Atoi(idStr)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	var book struct {
		ID         int    `json:"id"`
		Title      string `json:"title"`
		TotalPages int    `json:"total_pages"`
		Status     string `json:"status"`
	}

	err = h.DB.QueryRow("SELECT id, title, total_pages, status FROM books WHERE id = $1", id).
		Scan(&book.ID, &book.Title, &book.TotalPages, &book.Status)
	if err != nil {
		if err == sql.ErrNoRows {
			http.Error(w, "Book not found", http.StatusNotFound)
		} else {
			http.Error(w, "DB error", http.StatusInternalServerError)
		}
		return
	}

	type TOCItem struct {
		Title string `json:"title"`
		Page  int    `json:"page"`
	}
	toc := []TOCItem{}
	rows, err := h.DB.Query("SELECT title, page_number FROM toc WHERE book_id = $1 ORDER BY id ASC", id)
	if err == nil {
		defer rows.Close()
		for rows.Next() {
			var ti TOCItem
			if err := rows.Scan(&ti.Title, &ti.Page); err == nil {
				toc = append(toc, ti)
			}
		}
	}

	response := map[string]interface{}{
		"id":          book.ID,
		"title":       book.Title,
		"total_pages": book.TotalPages,
		"status":      book.Status,
		"toc":         toc,
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func (h *Handler) ServePageHandler(w http.ResponseWriter, r *http.Request) {
	bookIDStr := r.URL.Query().Get("book_id")
	pageStr := r.URL.Query().Get("page")

	if bookIDStr == "" || pageStr == "" {
		http.Error(w, "Missing book_id or page", http.StatusBadRequest)
		return
	}

	objectName := fmt.Sprintf("books/%s/pages/page_%s.webp", bookIDStr, pageStr)
	obj, err := h.Storage.GetObject(r.Context(), objectName)
	if err != nil {
		http.Error(w, "Failed to get image", http.StatusInternalServerError)
		return
	}
	defer obj.Close()

	w.Header().Set("Content-Type", "image/webp")

	w.Header().Set("Cache-Control", "public, max-age=3600")

	if _, err := io.Copy(w, obj); err != nil {
		log.Printf("Failed to stream image %s: %v", objectName, err)
	}
}

func (h *Handler) ListBooksHandler(w http.ResponseWriter, r *http.Request) {
	search := r.URL.Query().Get("q")

	query := "SELECT id, title, total_pages, status, created_at FROM books"
	var args []interface{}

	if search != "" {
		query += " WHERE title ILIKE $1"
		args = append(args, "%"+search+"%")
	}

	query += " ORDER BY created_at DESC"

	rows, err := h.DB.Query(query, args...)
	if err != nil {
		http.Error(w, "DB error", http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	type BookItem struct {
		ID         int       `json:"id"`
		Title      string    `json:"title"`
		TotalPages int       `json:"total_pages"`
		Status     string    `json:"status"`
		CreatedAt  time.Time `json:"created_at"`
	}

	books := []BookItem{}
	for rows.Next() {
		var b BookItem
		if err := rows.Scan(&b.ID, &b.Title, &b.TotalPages, &b.Status, &b.CreatedAt); err == nil {
			books = append(books, b)
		}
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(books)
}

func (h *Handler) DeleteBookHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodDelete {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	idStr := r.URL.Query().Get("id")
	if idStr == "" {
		http.Error(w, "Missing ID", http.StatusBadRequest)
		return
	}

	id, err := strconv.Atoi(idStr)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	var title string
	err = h.DB.QueryRow("SELECT title FROM books WHERE id = $1", id).Scan(&title)
	if err != nil {
		if err == sql.ErrNoRows {
			http.Error(w, "Book not found", http.StatusNotFound)
		} else {
			http.Error(w, "DB error", http.StatusInternalServerError)
		}
		return
	}

	ctx := context.Background()
	objectsCh := h.Storage.ListObjects(ctx, fmt.Sprintf("books/%d/", id))
	for obj := range objectsCh {
		if obj.Err != nil {
			log.Printf("Error listing object for deletion: %v", obj.Err)
			continue
		}
		err := h.Storage.RemoveObject(ctx, obj.Key)
		if err != nil {
			log.Printf("Failed to remove object %s: %v", obj.Key, err)
		}
	}

	_, err = h.DB.Exec("DELETE FROM books WHERE id = $1", id)
	if err != nil {
		http.Error(w, "Failed to delete from DB", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}
