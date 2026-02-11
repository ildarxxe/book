package main

import (
	"fmt"
	"log"
	"net/http"
	"os"

	"flipbook/internal/config"
	"flipbook/internal/database"
	"flipbook/internal/processor"
	"flipbook/internal/storage"
	transport "flipbook/internal/transport/http"
)

func main() {
	cfg := config.Load()

	db, err := database.Connect(cfg)
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}

	store, err := storage.New(cfg)
	if err != nil {
		log.Fatalf("Failed to init storage: %v", err)
	}

	proc := processor.New(os.TempDir())

	handler := transport.NewHandler(db, store, proc)

	mux := http.NewServeMux()
	mux.HandleFunc("/upload", handler.UploadHandler)
	mux.HandleFunc("/book", func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodDelete {
			handler.DeleteBookHandler(w, r)
		} else {
			handler.GetBookHandler(w, r)
		}
	})
	mux.HandleFunc("/books", handler.ListBooksHandler)
	mux.HandleFunc("/page", handler.ServePageHandler)

	corsMux := enableCors(mux)

	fmt.Printf("Server starting on port %s\n", cfg.ServerPort)
	if err := http.ListenAndServe(":"+cfg.ServerPort, corsMux); err != nil {
		log.Fatal(err)
	}
}

func enableCors(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS, PUT, DELETE")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
		if r.Method == "OPTIONS" {
			w.WriteHeader(http.StatusOK)
			return
		}
		next.ServeHTTP(w, r)
	})
}
