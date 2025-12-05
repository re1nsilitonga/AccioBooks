package main

import (
	"encoding/json"
	"fmt"
	"log"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

// Global variables
var (
	BACKEND_DIR       string
	ROOT_DIR          string
	DATA_DIR          string
	IMAGE_PROCESS_DIR string
	TEXT_PROCESS_DIR  string
)

// Structs for JSON responses
type Book struct {
	ID         interface{} `json:"id"`
	Title      string      `json:"title"`
	Author     string      `json:"author"`
	Synopsis   string      `json:"synopsis"`
	Content    string      `json:"content"`
	CoverImage string      `json:"cover_image"`
}

type SearchResult struct {
	ID         interface{} `json:"id"`
	Title      string      `json:"title"`
	Author     string      `json:"author"`
	Synopsis   string      `json:"synopsis"`
	Content    string      `json:"content"`
	CoverImage string      `json:"cover_image"`
	Similarity float64     `json:"similarity"`
}

type BooksResponse struct {
	Books []Book `json:"books"`
	Page  int    `json:"page"`
	Size  int    `json:"size"`
	Total int    `json:"total"`
}

type SearchResponse struct {
	Matches []SearchResult `json:"matches"`
}

type RecommendResponse struct {
	Recommendations []SearchResult `json:"recommendations"`
}

type Match struct {
	ID         string  `json:"id"`
	Similarity float64 `json:"similarity"`
}

type GoSearchOutput struct {
	Matches []Match `json:"matches"`
}

// Initialize paths
func initPaths() error {
	ex, err := os.Executable()
	if err != nil {
		return err
	}
	exePath := filepath.Dir(ex)

	// Check if running from go run (executable is in temp dir)
	// If so, use current working directory instead
	if strings.Contains(exePath, "AppData") || strings.Contains(exePath, "temp") {
		// Running from go run
		cwd, err := os.Getwd()
		if err != nil {
			return err
		}
		BACKEND_DIR = cwd
		ROOT_DIR = filepath.Join(cwd, "..", "..")
	} else {
		// Running from built binary
		BACKEND_DIR = exePath
		ROOT_DIR = filepath.Join(exePath, "..", "..")
	}

	DATA_DIR = filepath.Join(ROOT_DIR, "data")
	IMAGE_PROCESS_DIR = filepath.Join(BACKEND_DIR, "ImageProcess")
	TEXT_PROCESS_DIR = filepath.Join(BACKEND_DIR, "TextProcess")

	// Create directories if needed
	os.MkdirAll(DATA_DIR, 0755)
	os.MkdirAll(IMAGE_PROCESS_DIR, 0755)
	os.MkdirAll(TEXT_PROCESS_DIR, 0755)

	log.Printf("Paths initialized:\n  BACKEND_DIR: %s\n  ROOT_DIR: %s\n  DATA_DIR: %s\n", BACKEND_DIR, ROOT_DIR, DATA_DIR)

	return nil
}

// Build ImageProcess and TextProcess binaries
func buildBinaries() {
	log.Println("Building Go binaries...")

	// Build ImageProcess binary (image_preprocessing.exe)
	log.Println("  Building image_preprocessing.exe...")
	imgCmd := exec.Command("go", "build", "-o", "image_preprocessing.exe")
	imgCmd.Dir = IMAGE_PROCESS_DIR
	if err := imgCmd.Run(); err != nil {
		log.Printf("[ERROR] Failed to build image_preprocessing.exe: %v\n", err)
		log.Println("       Try manual build: cd src/backend/ImageProcess && go build -o image_preprocessing.exe")
	} else {
		log.Println("  ✓ image_preprocessing.exe built successfully")
	}

	// Build TextProcess binary (text_preprocessing.exe)
	log.Println("  Building text_preprocessing.exe...")
	txtCmd := exec.Command("go", "build", "-o", "text_preprocessing.exe")
	txtCmd.Dir = TEXT_PROCESS_DIR
	if err := txtCmd.Run(); err != nil {
		log.Printf("[ERROR] Failed to build text_preprocessing.exe: %v\n", err)
		log.Println("       Try manual build: cd src/backend/TextProcess && go build -o text_preprocessing.exe")
	} else {
		log.Println("  ✓ text_preprocessing.exe built successfully")
	}

	log.Println("Binary build complete!")
}

// Run preprocessing on startup
func generatePreproc() {
	log.Println("Starting preprocessing checks...")

	// Image preprocessing
	preproc_dir := filepath.Join(DATA_DIR, "preproc")
	required := []string{
		filepath.Join(preproc_dir, "image_mean.npy"),
		filepath.Join(preproc_dir, "Uk.npy"),
		filepath.Join(preproc_dir, "image_coeffs.npy"),
		filepath.Join(preproc_dir, "eigenvalues.npy"),
		filepath.Join(preproc_dir, "image_ids.json"),
	}

	allExist := true
	for _, f := range required {
		if _, err := os.Stat(f); err != nil {
			allExist = false
			break
		}
	}

	if !allExist {
		log.Println("Checking for Go preprocessing...")
		go_exe := filepath.Join(IMAGE_PROCESS_DIR, "image_preprocessing.exe")

		if _, err := os.Stat(go_exe); err == nil {
			log.Println("Running existing image_preprocessing.exe...")
			cmd := exec.Command(go_exe)
			cmd.Dir = IMAGE_PROCESS_DIR
			if err := cmd.Run(); err != nil {
				log.Printf("Error running image_preprocessing.exe: %v\n", err)
			}
		} else {
			log.Println("image_preprocessing.exe not found. Build it using: go build -o image_preprocessing.exe")
		}
	}

	// Text preprocessing
	log.Println("Checking text preprocessing...")
	preproc_text_dir := filepath.Join(DATA_DIR, "preproc")
	required_text := []string{
		filepath.Join(preproc_text_dir, "listKata.npy"),
		filepath.Join(preproc_text_dir, "matIDF_database.npy"),
		filepath.Join(preproc_text_dir, "U_database.npy"),
		filepath.Join(preproc_text_dir, "sigma_database.npy"),
		filepath.Join(preproc_text_dir, "D_database.npy"),
		filepath.Join(preproc_text_dir, "txt_metadata.json"),
	}

	allExistText := true
	for _, f := range required_text {
		if _, err := os.Stat(f); err != nil {
			allExistText = false
			break
		}
	}

	if allExistText {
		log.Println("Text preprocessing files already exist, skipping")
		return
	}

	log.Println("Generating text preprocessing...")
	text_exe := filepath.Join(TEXT_PROCESS_DIR, "text_preprocessing.exe")

	if _, err := os.Stat(text_exe); err != nil {
		log.Println("Building Go text preprocessing binary...")
		cmd := exec.Command("go", "build", "-o", "text_preprocessing.exe")
		cmd.Dir = TEXT_PROCESS_DIR
		if err := cmd.Run(); err != nil {
			log.Printf("[WARNING] Failed to build Go binary: %v\n", err)
			log.Println("You can build it manually: cd src/backend/TextProcess && go build -o text_preprocessing.exe")
			return
		}
	}

	if _, err := os.Stat(text_exe); err == nil {
		log.Println("Running Go text preprocessing...")
		cmd := exec.Command(text_exe)
		cmd.Dir = ROOT_DIR
		if err := cmd.Run(); err != nil {
			log.Printf("[WARNING] Text preprocessing failed: %v\n", err)
		}
	}
}

// Load books metadata
func loadBooksMetadata() map[string]map[string]interface{} {
	books_meta := make(map[string]map[string]interface{})
	books_file := filepath.Join(DATA_DIR, "books.json")

	data, err := os.ReadFile(books_file)
	if err != nil {
		return books_meta
	}

	json.Unmarshal(data, &books_meta)
	return books_meta
}

// Convert string to int or keep as string
func convertID(id string) interface{} {
	if num, err := strconv.Atoi(id); err == nil {
		return num
	}
	return id
}

// ======== 1. Ping endpoint ========
func ping(c *gin.Context) {
	c.JSON(200, gin.H{"message": "Backend is running"})
}

// ======== 2. List books endpoint ========
func listBooks(c *gin.Context) {
	page := c.DefaultQuery("page", "1")
	size := c.DefaultQuery("size", "20")
	pageNum, _ := strconv.Atoi(page)
	sizeNum, _ := strconv.Atoi(size)

	books_meta := loadBooksMetadata()

	var items []Book
	for bid, meta := range books_meta {
		// Safe type assertions with proper checks
		title := ""
		if val, ok := meta["title"].(string); ok {
			title = val
		}

		author := ""
		if val, ok := meta["author"].(string); ok {
			author = val
		}

		synopsis := ""
		if val, ok := meta["synopsis"].(string); ok {
			synopsis = val
		}

		cover := ""
		if val, ok := meta["cover"].(string); ok {
			cover = val
		}

		items = append(items, Book{
			ID:         convertID(bid),
			Title:      title,
			Author:     author,
			Synopsis:   synopsis,
			Content:    "",
			CoverImage: fmt.Sprintf("http://localhost:8000/static/%s", cover),
		})
	}

	start := (pageNum - 1) * sizeNum
	end := start + sizeNum
	if end > len(items) {
		end = len(items)
	}

	if start > len(items) {
		start = len(items)
	}

	resp := BooksResponse{
		Books: items[start:end],
		Page:  pageNum,
		Size:  sizeNum,
		Total: len(items),
	}

	c.JSON(200, resp)
}

// ======== 3. Get book endpoint ========
func getBook(c *gin.Context) {
	book_id := c.Param("book_id")
	books_meta := loadBooksMetadata()

	meta, exists := books_meta[book_id]
	if !exists {
		c.JSON(200, gin.H{})
		return
	}

	cover := ""
	if val, ok := meta["cover"].(string); ok {
		cover = val
	}

	content := ""
	if val, ok := meta["txt"].(string); ok {
		txt_file := filepath.Join(DATA_DIR, val)
		if data, err := os.ReadFile(txt_file); err == nil {
			content = string(data)
		}
	}

	cover_url := ""
	if cover != "" {
		cover_url = fmt.Sprintf("http://localhost:8000/static/%s", cover)
	}

	title := ""
	if val, ok := meta["title"].(string); ok {
		title = val
	}

	author := ""
	if val, ok := meta["author"].(string); ok {
		author = val
	}

	synopsis := ""
	if val, ok := meta["synopsis"].(string); ok {
		synopsis = val
	}

	book := Book{
		ID:         convertID(book_id),
		Title:      title,
		Author:     author,
		Synopsis:   synopsis,
		Content:    content,
		CoverImage: cover_url,
	}

	c.JSON(200, book)
}

// ======== 4. Search image endpoint ========
func searchImage(c *gin.Context) {
	file, err := c.FormFile("file")
	if err != nil {
		c.JSON(400, gin.H{"error": "No file provided"})
		return
	}

	temp_file := filepath.Join(BACKEND_DIR, "uploaded_query.jpg")
	if err := c.SaveUploadedFile(file, temp_file); err != nil {
		c.JSON(400, gin.H{"error": "Failed to save file"})
		return
	}

	// Call search_image function from Python module or Go equivalent
	matches := callImageSearch(temp_file)

	books_meta := loadBooksMetadata()
	resp := SearchResponse{Matches: []SearchResult{}}

	for _, m := range matches {
		bid := m.ID
		meta, exists := books_meta[bid]
		if !exists {
			continue
		}

		cover := ""
		if val, ok := meta["cover"].(string); ok {
			cover = val
		}

		cover_url := ""
		if cover != "" {
			cover_url = fmt.Sprintf("http://localhost:8000/static/covers/%s", filepath.Base(cover))
		}

		title := ""
		if val, ok := meta["title"].(string); ok {
			title = val
		}

		author := ""
		if val, ok := meta["author"].(string); ok {
			author = val
		}

		synopsis := ""
		if val, ok := meta["synopsis"].(string); ok {
			synopsis = val
		}

		resp.Matches = append(resp.Matches, SearchResult{
			ID:         convertID(bid),
			Title:      title,
			Author:     author,
			Synopsis:   synopsis,
			Content:    "",
			CoverImage: cover_url,
			Similarity: m.Similarity,
		})
	}

	c.JSON(200, resp)
}

// Call image search using Python
func callImageSearch(imagePath string) []Match {
	img_exe := filepath.Join(IMAGE_PROCESS_DIR, "image_preprocessing.exe")

	if _, err := os.Stat(img_exe); err != nil {
		log.Println("image_preprocessing.exe not found")
		return []Match{}
	}

	cmd := exec.Command(img_exe, "search-image", imagePath, "5")
	cmd.Dir = ROOT_DIR

	output, err := cmd.Output()
	if err != nil {
		log.Printf("Error calling image_preprocessing (image search): %v\n", err)
		return []Match{}
	}

	// Parse JSON output
	var result GoSearchOutput
	if err := json.Unmarshal(output, &result); err != nil {
		log.Printf("Error parsing image search result: %v\n", err)
		return []Match{}
	}

	return result.Matches
}

// ======== 5. Search by title endpoint ========
func searchByTitle(c *gin.Context) {
	query := c.Query("query")
	k := c.DefaultQuery("k", "5")
	kNum, _ := strconv.Atoi(k)

	// TODO: Call text search function
	matches := callTitleSearch(query, kNum)

	books_meta := loadBooksMetadata()
	resp := SearchResponse{Matches: []SearchResult{}}

	for _, m := range matches {
		bid := m.ID
		meta, exists := books_meta[bid]
		if !exists {
			continue
		}

		cover := ""
		if val, ok := meta["cover"].(string); ok {
			cover = val
		}

		cover_url := ""
		if cover != "" {
			cover_url = fmt.Sprintf("http://localhost:8000/static/%s", cover)
		}

		title := ""
		if val, ok := meta["title"].(string); ok {
			title = val
		}

		author := ""
		if val, ok := meta["author"].(string); ok {
			author = val
		}

		synopsis := ""
		if val, ok := meta["synopsis"].(string); ok {
			synopsis = val
		}

		resp.Matches = append(resp.Matches, SearchResult{
			ID:         convertID(bid),
			Title:      title,
			Author:     author,
			Synopsis:   synopsis,
			Content:    "",
			CoverImage: cover_url,
			Similarity: m.Similarity,
		})
	}

	c.JSON(200, resp)
}

// Call title search using Go binary
func callTitleSearch(query string, k int) []Match {
	text_exe := filepath.Join(TEXT_PROCESS_DIR, "text_preprocessing.exe")

	if _, err := os.Stat(text_exe); err != nil {
		log.Println("text_preprocessing.exe not found")
		return []Match{}
	}

	cmd := exec.Command(text_exe, "search-title", query, strconv.Itoa(k))
	cmd.Dir = ROOT_DIR

	output, err := cmd.Output()
	if err != nil {
		log.Printf("Error calling text_preprocessing (search-title): %v\n", err)
		return []Match{}
	}

	var result GoSearchOutput
	if err := json.Unmarshal(output, &result); err != nil {
		log.Printf("Error parsing title search result: %v\n", err)
		return []Match{}
	}

	return result.Matches
}

// ======== 6. Search by topic endpoint ========
func searchByTopic(c *gin.Context) {
	query := c.Query("query")
	k := c.DefaultQuery("k", "5")
	kNum, _ := strconv.Atoi(k)

	matches := callTopicSearch(query, kNum)

	books_meta := loadBooksMetadata()
	resp := SearchResponse{Matches: []SearchResult{}}

	for _, m := range matches {
		bid := m.ID
		meta, exists := books_meta[bid]
		if !exists {
			continue
		}

		cover := ""
		if val, ok := meta["cover"].(string); ok {
			cover = val
		}

		cover_url := ""
		if cover != "" {
			cover_url = fmt.Sprintf("http://localhost:8000/static/%s", cover)
		}

		title := ""
		if val, ok := meta["title"].(string); ok {
			title = val
		}

		author := ""
		if val, ok := meta["author"].(string); ok {
			author = val
		}

		synopsis := ""
		if val, ok := meta["synopsis"].(string); ok {
			synopsis = val
		}

		resp.Matches = append(resp.Matches, SearchResult{
			ID:         convertID(bid),
			Title:      title,
			Author:     author,
			Synopsis:   synopsis,
			Content:    "",
			CoverImage: cover_url,
			Similarity: m.Similarity,
		})
	}

	c.JSON(200, resp)
}

// Call topic search using Go binary
func callTopicSearch(query string, k int) []Match {
	text_exe := filepath.Join(TEXT_PROCESS_DIR, "text_preprocessing.exe")

	if _, err := os.Stat(text_exe); err != nil {
		log.Println("text_preprocessing.exe not found")
		return []Match{}
	}

	cmd := exec.Command(text_exe, "search-topic", query, strconv.Itoa(k))
	cmd.Dir = ROOT_DIR

	output, err := cmd.Output()
	if err != nil {
		log.Printf("Error calling text_preprocessing (search-topic): %v\n", err)
		return []Match{}
	}

	var result GoSearchOutput
	if err := json.Unmarshal(output, &result); err != nil {
		log.Printf("Error parsing topic search result: %v\n", err)
		return []Match{}
	}

	return result.Matches
}

// ======== 7. Recommend books endpoint ========
func recommendBooks(c *gin.Context) {
	book_id := c.Param("book_id")
	bookIDNum, _ := strconv.Atoi(book_id)

	matches := callRecommendSearch(bookIDNum)

	books_meta := loadBooksMetadata()
	resp := RecommendResponse{Recommendations: []SearchResult{}}

	for _, m := range matches {
		bid := m.ID
		meta, exists := books_meta[bid]
		if !exists {
			continue
		}

		cover := ""
		if val, ok := meta["cover"].(string); ok {
			cover = val
		}

		cover_url := ""
		if cover != "" {
			cover_url = fmt.Sprintf("http://localhost:8000/static/%s", cover)
		}

		title := ""
		if val, ok := meta["title"].(string); ok {
			title = val
		}

		author := ""
		if val, ok := meta["author"].(string); ok {
			author = val
		}

		synopsis := ""
		if val, ok := meta["synopsis"].(string); ok {
			synopsis = val
		}

		resp.Recommendations = append(resp.Recommendations, SearchResult{
			ID:         convertID(bid),
			Title:      title,
			Author:     author,
			Synopsis:   synopsis,
			Content:    "",
			CoverImage: cover_url,
			Similarity: m.Similarity,
		})
	}

	c.JSON(200, resp)
}

// Call recommendation search using Python
func callRecommendSearch(bookID int) []Match {
	text_exe := filepath.Join(TEXT_PROCESS_DIR, "text_preprocessing.exe")

	if _, err := os.Stat(text_exe); err != nil {
		log.Println("text_preprocessing.exe not found")
		return []Match{}
	}

	cmd := exec.Command(text_exe, "search-query", strconv.Itoa(bookID), "5")
	cmd.Dir = ROOT_DIR

	output, err := cmd.Output()
	if err != nil {
		log.Printf("Error calling text_preprocessing (search-query): %v\n", err)
		return []Match{}
	}

	var result GoSearchOutput
	if err := json.Unmarshal(output, &result); err != nil {
		log.Printf("Error parsing recommendation search result: %v\n", err)
		return []Match{}
	}

	return result.Matches
}

// ======== 8. Search by text file endpoint ========
func searchTextFile(c *gin.Context) {
	file, err := c.FormFile("file")
	if err != nil {
		c.JSON(400, gin.H{"error": "No file provided"})
		return
	}

	filename := file.Filename
	if !strings.HasSuffix(strings.ToLower(filename), ".txt") {
		c.JSON(400, gin.H{"matches": []SearchResult{}, "error": "Only .txt files are supported"})
		return
	}

	k := c.DefaultQuery("k", "5")
	kNum, _ := strconv.Atoi(k)

	// Save temp file
	temp_txt := filepath.Join(BACKEND_DIR, "uploaded_query.txt")
	if err := c.SaveUploadedFile(file, temp_txt); err != nil {
		c.JSON(400, gin.H{"matches": []SearchResult{}, "error": "Failed to save file"})
		return
	}

	// Try Go binary first
	matches := callTextFileSearch(temp_txt, kNum)
	if len(matches) == 0 {
		// Fallback to Python
		log.Println("Go binary not available, attempting Python fallback...")
		// TODO: Implement Python fallback
	}

	books_meta := loadBooksMetadata()
	resp := SearchResponse{Matches: []SearchResult{}}

	for _, m := range matches {
		bid := m.ID
		meta, exists := books_meta[bid]
		if !exists {
			continue
		}

		cover := ""
		if val, ok := meta["cover"].(string); ok {
			cover = val
		}

		cover_url := ""
		if cover != "" {
			cover_url = fmt.Sprintf("http://localhost:8000/static/%s", cover)
		}

		title := ""
		if val, ok := meta["title"].(string); ok {
			title = val
		}

		author := ""
		if val, ok := meta["author"].(string); ok {
			author = val
		}

		synopsis := ""
		if val, ok := meta["synopsis"].(string); ok {
			synopsis = val
		}

		resp.Matches = append(resp.Matches, SearchResult{
			ID:         convertID(bid),
			Title:      title,
			Author:     author,
			Synopsis:   synopsis,
			Content:    "",
			CoverImage: cover_url,
			Similarity: m.Similarity,
		})
	}

	c.JSON(200, resp)
}

// Call text file search via Go binary
func callTextFileSearch(filePath string, k int) []Match {
	text_exe := filepath.Join(TEXT_PROCESS_DIR, "text_preprocessing.exe")

	if _, err := os.Stat(text_exe); err != nil {
		log.Println("text_preprocessing.exe not found")
		return []Match{}
	}

	cmd := exec.Command(text_exe, "search-file", filePath, strconv.Itoa(k))
	cmd.Dir = ROOT_DIR

	output, err := cmd.Output()
	if err != nil {
		log.Printf("Error calling text_preprocessing (search-file): %v\n", err)
		return []Match{}
	}

	var result GoSearchOutput
	if err := json.Unmarshal(output, &result); err != nil {
		log.Printf("Error parsing file search result: %v\n", err)
		return []Match{}
	}

	return result.Matches
}

// ======== Serve static files ========
func serveStatic(c *gin.Context) {
	filepathParam := c.Param("filepath")
	staticPath := filepath.Join(DATA_DIR, filepathParam)

	// Security check - prevent directory traversal
	if !strings.HasPrefix(staticPath, DATA_DIR) {
		c.AbortWithStatusJSON(400, gin.H{"error": "Invalid path"})
		return
	}

	c.File(staticPath)
}

// Main function
func main() {
	// Initialize paths
	if err := initPaths(); err != nil {
		log.Fatalf("Failed to initialize paths: %v\n", err)
	}

	// Build binaries
	buildBinaries()

	// Run preprocessing on startup
	generatePreproc()

	// Setup Gin router
	router := gin.Default()

	// CORS middleware
	router.Use(cors.Default())

	// Routes
	router.GET("/", ping)
	router.GET("/api/books", listBooks)
	router.GET("/api/book/:book_id", getBook)
	router.POST("/api/search-image", searchImage)
	router.GET("/api/search-text", searchByTitle)
	router.GET("/api/search-topic", searchByTopic)
	router.GET("/api/recommend/:book_id", recommendBooks)
	router.POST("/api/search-text-file", searchTextFile)
	router.StaticFS("/static", gin.Dir(DATA_DIR, false))

	// Start server (bind to 0.0.0.0 for Docker/container access)
	log.Println("Starting server on http://0.0.0.0:8000")
	router.Run("0.0.0.0:8000")
}
