package processor

import (
	"fmt"
	"log"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"
)

type PDFProcessor struct {
	WorkDir string
}

func New(workDir string) *PDFProcessor {
	return &PDFProcessor{WorkDir: workDir}
}

func (p *PDFProcessor) ExtractPages(pdfPath string, bookID int) ([]string, error) {
	outputDir := filepath.Join(p.WorkDir, fmt.Sprintf("book_%d", bookID))
	if err := os.MkdirAll(outputDir, 0755); err != nil {
		return nil, err
	}

	outputPathPattern := filepath.Join(outputDir, "page_%d.webp")
	cmd := exec.Command("mutool", "draw", "-o", outputPathPattern, "-r", "150", pdfPath)

	if output, err := cmd.CombinedOutput(); err != nil {
		return nil, fmt.Errorf("mutool failed: %s, output: %s", err, string(output))
	}

	files, err := os.ReadDir(outputDir)
	if err != nil {
		return nil, err
	}

	var paths []string
	for _, f := range files {
		if strings.HasSuffix(f.Name(), ".webp") {
			paths = append(paths, filepath.Join(outputDir, f.Name()))
		}
	}

	sort.Slice(paths, func(i, j int) bool {
		iv := strings.TrimPrefix(filepath.Base(paths[i]), "page_")
		iv = strings.TrimSuffix(iv, ".webp")
		jv := strings.TrimPrefix(filepath.Base(paths[j]), "page_")
		jv = strings.TrimSuffix(jv, ".webp")
		in, _ := strconv.Atoi(iv)
		jn, _ := strconv.Atoi(jv)
		return in < jn
	})

	return paths, nil
}

type TOCItem struct {
	Title string
	Page  int
	Level int
}

func (p *PDFProcessor) ParseTOC(pdfPath string) ([]TOCItem, error) {

	cmd := exec.Command("mutool", "show", pdfPath, "outline")
	output, err := cmd.Output()
	if err != nil {
		log.Printf("mutool outline failed for %s: %v", pdfPath, err)
		return []TOCItem{}, nil
	}

	raw := string(output)
	log.Printf("Raw TOC output for %s:\n%s", pdfPath, raw)

	items := parseMutoolOutline(raw)

	if len(items) == 0 {
		log.Printf("No TOC items found for %s, trying aggressive pattern matching", pdfPath)
	}

	log.Printf("Parsed %d TOC items for %s", len(items), pdfPath)
	return items, nil
}

func parseMutoolOutline(raw string) []TOCItem {
	var items []TOCItem
	lines := strings.Split(raw, "\n")

	for _, line := range lines {
		trimmed := strings.TrimSpace(line)
		if trimmed == "" {
			continue
		}

		title := ""
		titleStart := strings.Index(line, "\"")
		titleEnd := strings.LastIndex(line, "\"")

		if titleStart != -1 && titleEnd > titleStart {
			title = line[titleStart+1 : titleEnd]
		} else {

			hashIdx := strings.Index(line, "#")
			if hashIdx != -1 {
				title = strings.TrimSpace(line[:hashIdx])
				title = strings.TrimLeft(title, "|+- \t")
			}
		}

		page := 0
		pageMatch := regexp.MustCompile(`#(?:page=)?(\d+)`).FindStringSubmatch(line)
		if len(pageMatch) > 1 {
			page, _ = strconv.Atoi(pageMatch[1])
		}

		level := strings.Count(line, "|") + strings.Count(line, "+")
		if level == 0 {
			leadingSpaces := len(line) - len(strings.TrimLeft(line, " \t"))
			level = leadingSpaces / 4
		}

		if title != "" && page > 0 {
			items = append(items, TOCItem{
				Title: title,
				Page:  page,
				Level: level,
			})
		}
	}
	return items
}
