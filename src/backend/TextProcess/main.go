package main

import (
	"encoding/json"
	"fmt"
	"math"
	"os"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/kljensen/snowball"
	"gonum.org/v1/gonum/mat"
)

var stopwords = map[string]bool{
	"a": true, "about": true, "above": true, "after": true, "again": true,
	"against": true, "all": true, "am": true, "an": true, "and": true,
	"any": true, "are": true, "as": true, "at": true, "be": true,
	"because": true, "been": true, "before": true, "being": true, "below": true,
	"between": true, "both": true, "but": true, "by": true, "can": true,
	"did": true, "do": true, "does": true, "doing": true, "down": true,
	"during": true, "each": true, "few": true, "for": true, "from": true,
	"further": true, "had": true, "has": true, "have": true, "having": true,
	"he": true, "her": true, "here": true, "hers": true, "herself": true,
	"him": true, "himself": true, "his": true, "how": true, "i": true,
	"if": true, "in": true, "into": true, "is": true, "it": true,
	"its": true, "itself": true, "just": true, "me": true, "might": true,
	"more": true, "most": true, "my": true, "myself": true, "no": true,
	"nor": true, "not": true, "now": true, "of": true, "off": true,
	"on": true, "once": true, "only": true, "or": true, "other": true,
	"our": true, "ours": true, "ourselves": true, "out": true, "over": true,
	"own": true, "s": true, "same": true, "she": true, "should": true,
	"so": true, "some": true, "such": true, "t": true, "than": true,
	"that": true, "the": true, "their": true, "theirs": true, "them": true,
	"themselves": true, "then": true, "there": true, "these": true, "they": true,
	"this": true, "those": true, "through": true, "to": true, "too": true,
	"under": true, "until": true, "up": true, "very": true, "was": true,
	"we": true, "were": true, "what": true, "when": true, "where": true,
	"which": true, "while": true, "who": true, "whom": true, "why": true,
	"will": true, "with": true, "would": true, "you": true, "your": true,
	"yours": true, "yourself": true, "yourselves": true,
}

type BookMeta struct {
	ID    string `json:"id"`
	Title string `json:"title"`
	Txt   string `json:"txt"`
}

// PreprocessText: tokenize, lowercase, remove stopwords, stem
func PreprocessText(text string) []string {
	// Convert to lowercase and split by non-alpha
	words := strings.FieldsFunc(strings.ToLower(text), func(r rune) bool {
		return !((r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z'))
	})

	result := make([]string, 0, len(words))
	for _, word := range words {
		if len(word) > 1 && !stopwords[word] {
			// Stem using Snowball
			stemmed, err := snowball.Stem(word, "english", true)
			if err == nil && len(stemmed) > 0 {
				result = append(result, stemmed)
			}
		}
	}
	return result
}

// BuildTermDocumentMatrix: parallel preprocessing + vocab building
func BuildTermDocumentMatrix(docs []string) ([]string, map[int]map[int]float64, int, int) {
	fmt.Printf("   Preprocessing %d dokumen (parallel)...\n", len(docs))

	numWorkers := runtime.NumCPU()
	type Result struct {
		idx    int
		tokens []string
	}

	results := make(chan Result, len(docs))
	var wg sync.WaitGroup

	chunkSize := (len(docs) + numWorkers - 1) / numWorkers
	for w := 0; w < numWorkers; w++ {
		start := w * chunkSize
		end := start + chunkSize
		if end > len(docs) {
			end = len(docs)
		}

		wg.Add(1)
		go func(s, e int) {
			defer wg.Done()
			for i := s; i < e; i++ {
				tokens := PreprocessText(docs[i])
				results <- Result{idx: i, tokens: tokens}
			}
		}(start, end)
	}

	go func() {
		wg.Wait()
		close(results)
	}()

	// Collect results
	preprocessed := make([][]string, len(docs))
	processed := 0
	for res := range results {
		preprocessed[res.idx] = res.tokens
		processed++
		if processed%100 == 0 || processed == len(docs) {
			fmt.Printf("      Progress: %d/%d docs\r", processed, len(docs))
		}
	}
	fmt.Println()

	fmt.Println("   Building vocabulary...")

	// Build vocabulary
	termIndex := make(map[string]int)
	termList := []string{}

	for _, tokens := range preprocessed {
		for _, token := range tokens {
			if _, exists := termIndex[token]; !exists {
				termIndex[token] = len(termList)
				termList = append(termList, token)
			}
		}
	}

	fmt.Printf("   Vocabulary: %d unique terms (before filtering)\\n", len(termList))

	// Moderate Filter: balance quality and performance
	fmt.Println("   Filtering vocabulary...")
	termDocCount := make(map[string]int)
	for _, tokens := range preprocessed {
		seen := make(map[string]bool)
		for _, token := range tokens {
			if !seen[token] {
				termDocCount[token]++
				seen[token] = true
			}
		}
	}

	minDocs := 2                              // Keep terms in at least 2 docs for quality
	maxDocs := int(float64(len(docs)) * 0.70) // Remove very common terms (top 70%)

	// Limit max vocabulary size for performance
	maxVocabSize := 30000 // Balanced vocabulary for cross-era philosophical matching

	// Collect valid terms with their counts
	type termCount struct {
		term  string
		count int
	}
	validTerms := []termCount{}
	for _, term := range termList {
		count := termDocCount[term]
		if count >= minDocs && count <= maxDocs {
			validTerms = append(validTerms, termCount{term, count})
		}
	}

	// Sort by document frequency (descending) and take top N
	for i := 0; i < len(validTerms); i++ {
		for j := i + 1; j < len(validTerms); j++ {
			if validTerms[j].count > validTerms[i].count {
				validTerms[i], validTerms[j] = validTerms[j], validTerms[i]
			}
		}
	}

	// Keep only top maxVocabSize terms
	if len(validTerms) > maxVocabSize {
		validTerms = validTerms[:maxVocabSize]
	}

	filteredTermList := []string{}
	filteredTermIndex := make(map[string]int)
	for _, tc := range validTerms {
		filteredTermIndex[tc.term] = len(filteredTermList)
		filteredTermList = append(filteredTermList, tc.term)
	}

	termList = filteredTermList
	termIndex = filteredTermIndex

	fmt.Printf("   Vocabulary: %d unique terms (after filtering)\\n", len(termList))
	fmt.Println("   Building sparse matrix...")

	// Build sparse matrix as map[row]map[col]value
	sparse := make(map[int]map[int]float64)

	for docIdx, tokens := range preprocessed {
		termCount := make(map[string]int)
		for _, token := range tokens {
			termCount[token]++
		}

		for term, count := range termCount {
			termIdx, exists := termIndex[term]
			if !exists {
				continue // Skip filtered terms
			}
			if sparse[termIdx] == nil {
				sparse[termIdx] = make(map[int]float64)
			}
			sparse[termIdx][docIdx] = float64(count)
		}
	}

	M := len(termList)
	D := len(docs)

	fmt.Printf("   Matrix: %d terms x %d docs\n", M, D)

	return termList, sparse, M, D
}

// ComputeTF: normalize columns
func ComputeTF(sparse map[int]map[int]float64, M, D int) map[int]map[int]float64 {
	// Compute column sums
	colSums := make([]float64, D)
	for _, row := range sparse {
		for col, val := range row {
			colSums[col] += val
		}
	}

	// Normalize
	tf := make(map[int]map[int]float64)
	for row, cols := range sparse {
		tf[row] = make(map[int]float64)
		for col, val := range cols {
			if colSums[col] > 0 {
				tf[row][col] = val / colSums[col]
			}
		}
	}

	return tf
}

// ComputeIDF: diagonal matrix
func ComputeIDF(sparse map[int]map[int]float64, M, D int) []float64 {
	df := make([]float64, M)
	for row, cols := range sparse {
		df[row] = float64(len(cols))
	}

	idf := make([]float64, M)
	for i := 0; i < M; i++ {
		idf[i] = math.Log10(float64(D) / (1.0 + df[i]))
	}

	return idf
}

// ComputeTFIDF: element-wise multiply
func ComputeTFIDF(tf map[int]map[int]float64, idf []float64, M int) map[int]map[int]float64 {
	tfidf := make(map[int]map[int]float64)
	for row, cols := range tf {
		tfidf[row] = make(map[int]float64)
		for col, val := range cols {
			tfidf[row][col] = val * idf[row]
		}
	}
	return tfidf
}

// RandomizedSVD: approximate top-k singular values/vectors
func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}

func main() {
	// Subcommand: search-title <query> [k]
	if len(os.Args) > 1 && os.Args[1] == "search-title" {
		if len(os.Args) < 3 {
			fmt.Println(`{"matches":[],"error":"usage: search-title <query> [k]"}`)
			return
		}
		query := os.Args[2]
		k := 5
		if len(os.Args) >= 4 {
			if vv, err := strconv.Atoi(os.Args[3]); err == nil && vv > 0 {
				k = vv
			}
		}
		if err := RunSearchTitle(query, k); err != nil {
			fmt.Printf(`{"matches":[],"error":"%s"}`+"\n", escapeJSON(err.Error()))
		}
		return
	}

	// Subcommand: search-topic <query> [k]
	if len(os.Args) > 1 && os.Args[1] == "search-topic" {
		if len(os.Args) < 3 {
			fmt.Println(`{"matches":[],"error":"usage: search-topic <query> [k]"}`)
			return
		}
		query := os.Args[2]
		k := 5
		if len(os.Args) >= 4 {
			if vv, err := strconv.Atoi(os.Args[3]); err == nil && vv > 0 {
				k = vv
			}
		}
		if err := RunSearchTopic(query, k); err != nil {
			fmt.Printf(`{"matches":[],"error":"%s"}`+"\n", escapeJSON(err.Error()))
		}
		return
	}

	// Subcommand: search-query <bookID> [k]
	if len(os.Args) > 1 && os.Args[1] == "search-query" {
		if len(os.Args) < 3 {
			fmt.Println(`{"matches":[],"error":"usage: search-query <bookID> [k]"}`)
			return
		}
		bookID := os.Args[2]
		k := 5
		if len(os.Args) >= 4 {
			if vv, err := strconv.Atoi(os.Args[3]); err == nil && vv > 0 {
				k = vv
			}
		}
		if err := RunSearchQuery(bookID, k); err != nil {
			fmt.Printf(`{"matches":[],"error":"%s"}`+"\n", escapeJSON(err.Error()))
		}
		return
	}

	// Subcommand: search-file <txtPath> [k]
	if len(os.Args) > 1 && os.Args[1] == "search-file" {
		if len(os.Args) < 3 {
			fmt.Println(`{"matches":[],"error":"usage: search-file <path> [k]"}`)
			return
		}
		txtPath := os.Args[2]
		k := 5
		if len(os.Args) >= 4 {
			if vv, err := strconv.Atoi(os.Args[3]); err == nil && vv > 0 {
				k = vv
			}
		}
		if err := runSearchFile(txtPath, k); err != nil {
			fmt.Printf(`{"matches":[],"error":"%s"}`+"\n", escapeJSON(err.Error()))
		}
		return
	}

	// Get executable directory
	exePath, err := os.Executable()
	if err != nil {
		panic(err)
	}
	exeDir := filepath.Dir(exePath)

	// Base directory is 3 levels up from executable (src/backend/TextProcess -> root)
	baseDir := filepath.Join(exeDir, "..", "..", "..")
	baseDir, _ = filepath.Abs(baseDir)

	booksJSON := filepath.Join(baseDir, "data", "books.json")
	txtDir := filepath.Join(baseDir, "data", "txt")
	outputDir := filepath.Join(baseDir, "data", "preproc")

	// Check if files exist
	requiredFiles := []string{
		filepath.Join(outputDir, "listKata.npy"),
		filepath.Join(outputDir, "matIDF_database.npy"),
		filepath.Join(outputDir, "U_database.npy"),
		filepath.Join(outputDir, "sigma_database.npy"),
		filepath.Join(outputDir, "D_database.npy"),
		filepath.Join(outputDir, "txt_metadata.json"),
	}

	allExist := true
	for _, f := range requiredFiles {
		if _, err := os.Stat(f); os.IsNotExist(err) {
			allExist = false
			break
		}
	}

	if allExist {
		fmt.Println("========================================")
		fmt.Println("  Text preprocessing exists, skip!")
		fmt.Println("========================================")
		return
	}

	fmt.Println("========================================")
	fmt.Println("====== TEXT PREPROCESSING (GO) ======")
	fmt.Println("========================================")
	start := time.Now()

	// Load books.json
	fmt.Println("\n[STEP 1] Loading dataset...")
	data, err := os.ReadFile(booksJSON)
	if err != nil {
		panic(err)
	}

	var books map[string]BookMeta
	if err := json.Unmarshal(data, &books); err != nil {
		panic(err)
	}

	// Read all texts
	fmt.Println("\n[STEP 2] Reading documents...")
	ids := []string{}
	titles := []string{}
	docs := []string{}

	for id, meta := range books {
		txtPath := filepath.Join(txtDir, filepath.Base(meta.Txt))
		content, err := os.ReadFile(txtPath)
		if err != nil {
			fmt.Printf("   Skip %s: %v\n", id, err)
			continue
		}

		ids = append(ids, id)
		titles = append(titles, meta.Title)
		docs = append(docs, string(content))
	}

	fmt.Printf("   Loaded %d documents\n", len(docs))

	// Build term-document matrix
	fmt.Println("\n[STEP 3] Building term-document matrix...")
	termList, sparse, M, D := BuildTermDocumentMatrix(docs)

	// TF-IDF
	fmt.Println("\n[STEP 4] Computing TF-IDF...")
	tf := ComputeTF(sparse, M, D)
	idf := ComputeIDF(sparse, M, D)
	tfidf := ComputeTFIDF(tf, idf, M)

	// SVD
	fmt.Println("\n[STEP 5] Computing LSA (SVD)...")
	k := 150 // Optimal dimensions for semantic matching
	if k > D {
		k = D
	}
	fmt.Printf("   Using k=%d components\n", k)
	U, sigma, V := RandomizedLSA(tfidf, M, D, k)

	// Compute D = V @ diag(sigma)
	fmt.Println("\n[STEP 6] Computing document representations...")
	D_mat := mat.NewDense(D, k, nil)
	for i := 0; i < D; i++ {
		for j := 0; j < k; j++ {
			D_mat.Set(i, j, V.At(i, j)*sigma[j])
		}
	}

	// Save results
	fmt.Println("\n[STEP 7] Saving results...")
	os.MkdirAll(outputDir, 0755)

	SaveNumpyArray(filepath.Join(outputDir, "listKata.npy"), termList)
	SaveNumpyFloatArray(filepath.Join(outputDir, "matIDF_database.npy"), idf)
	SaveNumpyMatrix(filepath.Join(outputDir, "U_database.npy"), U)
	SaveNumpyFloatArray(filepath.Join(outputDir, "sigma_database.npy"), sigma)
	SaveNumpyMatrix(filepath.Join(outputDir, "D_database.npy"), D_mat)

	metadata := make([]map[string]string, len(ids))
	for i := range ids {
		metadata[i] = map[string]string{"id": ids[i], "title": titles[i]}
	}
	metaJSON, _ := json.MarshalIndent(metadata, "", "  ")
	os.WriteFile(filepath.Join(outputDir, "txt_metadata.json"), metaJSON, 0644)

	fmt.Printf("\n========================================\n")
	fmt.Printf("  COMPLETE (%.2fs)\n", time.Since(start).Seconds())
	fmt.Println("========================================")
}

// Helper functions to save numpy-compatible files
func SaveNumpyArray(path string, data []string) {
	f, _ := os.Create(path)
	defer f.Close()
	for _, s := range data {
		f.WriteString(s + "\n")
	}
}

func SaveNumpyFloatArray(path string, data []float64) {
	f, _ := os.Create(path)
	defer f.Close()
	for _, v := range data {
		b := math.Float64bits(v)
		f.Write([]byte{
			byte(b), byte(b >> 8), byte(b >> 16), byte(b >> 24),
			byte(b >> 32), byte(b >> 40), byte(b >> 48), byte(b >> 56),
		})
	}
}

func SaveNumpyMatrix(path string, m *mat.Dense) {
	r, c := m.Dims()
	f, _ := os.Create(path)
	defer f.Close()

	// Write dimensions as text header
	fmt.Fprintf(f, "%d %d\n", r, c)

	// Write data as float64 binary
	for i := 0; i < r; i++ {
		for j := 0; j < c; j++ {
			v := m.At(i, j)
			b := math.Float64bits(v)
			f.Write([]byte{
				byte(b), byte(b >> 8), byte(b >> 16), byte(b >> 24),
				byte(b >> 32), byte(b >> 40), byte(b >> 48), byte(b >> 56),
			})
		}
	}
}
