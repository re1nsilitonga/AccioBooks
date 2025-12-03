package main

import (
	"bufio"
	"encoding/binary"
	"encoding/json"
	"errors"
	"math"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
)

type TextSearchMatch struct {
	ID         string  `json:"id"`
	Similarity float64 `json:"similarity"`
}

// LoadLSAResult loads LSA preprocessing results
func LoadLSAResult(preproc string) (ids []string, titles []string, listKata []string, idf []float64, U [][]float64, sigma []float64, D [][]float64, err error) {
	// Load listKata
	listFile, _ := os.Open(filepath.Join(preproc, "listKata.npy"))
	defer listFile.Close()
	sc := bufio.NewScanner(listFile)
	for sc.Scan() {
		line := strings.TrimSpace(sc.Text())
		if line != "" {
			listKata = append(listKata, line)
		}
	}

	// Load IDF
	idfBytes, err := os.ReadFile(filepath.Join(preproc, "matIDF_database.npy"))
	if err != nil {
		return
	}
	if len(idfBytes)%8 != 0 {
		err = errors.New("invalid IDF length")
		return
	}
	n := len(idfBytes) / 8
	idf = make([]float64, n)
	for i := 0; i < n; i++ {
		bits := binary.LittleEndian.Uint64(idfBytes[i*8 : (i+1)*8])
		idf[i] = math.Float64frombits(bits)
	}

	// Load U matrix
	UFile, _ := os.Open(filepath.Join(preproc, "U_database.npy"))
	defer UFile.Close()
	rd := bufio.NewReader(UFile)
	header, _ := rd.ReadString('\n')
	parts := strings.Fields(strings.TrimSpace(header))
	M, _ := strconv.Atoi(parts[0])
	k, _ := strconv.Atoi(parts[1])

	UData, _ := os.ReadFile(filepath.Join(preproc, "U_database.npy"))
	offset := len(header)
	bin := UData[offset:]
	U = make([][]float64, M)
	for i := 0; i < M; i++ {
		row := make([]float64, k)
		for j := 0; j < k; j++ {
			idx := (i*k + j) * 8
			bits := binary.LittleEndian.Uint64(bin[idx : idx+8])
			row[j] = math.Float64frombits(bits)
		}
		U[i] = row
	}

	// Load sigma
	sigmaBytes, _ := os.ReadFile(filepath.Join(preproc, "sigma_database.npy"))
	if len(sigmaBytes)%8 == 0 {
		n := len(sigmaBytes) / 8
		sigma = make([]float64, n)
		for i := 0; i < n; i++ {
			bits := binary.LittleEndian.Uint64(sigmaBytes[i*8 : (i+1)*8])
			sigma[i] = math.Float64frombits(bits)
		}
	}

	// Load D matrix
	DFile, _ := os.Open(filepath.Join(preproc, "D_database.npy"))
	defer DFile.Close()
	rd = bufio.NewReader(DFile)
	header, _ = rd.ReadString('\n')
	parts = strings.Fields(strings.TrimSpace(header))
	N, _ := strconv.Atoi(parts[0])
	k, _ = strconv.Atoi(parts[1])

	DData, _ := os.ReadFile(filepath.Join(preproc, "D_database.npy"))
	offset = len(header)
	bin = DData[offset:]
	D = make([][]float64, N)
	for i := 0; i < N; i++ {
		row := make([]float64, k)
		for j := 0; j < k; j++ {
			idx := (i*k + j) * 8
			bits := binary.LittleEndian.Uint64(bin[idx : idx+8])
			row[j] = math.Float64frombits(bits)
		}
		D[i] = row
	}

	// Load metadata
	metaBytes, _ := os.ReadFile(filepath.Join(preproc, "txt_metadata.json"))
	var metadata []map[string]string
	json.Unmarshal(metaBytes, &metadata)
	for _, m := range metadata {
		ids = append(ids, m["id"])
		titles = append(titles, m["title"])
	}

	return
}

// CosineSimilarityDouble computes cosine similarity for float64 vectors
func CosineSimilarityDouble(a, b []float64) float64 {
	if len(a) != len(b) {
		return 0
	}
	var dot, na, nb float64
	for i := 0; i < len(a); i++ {
		dot += a[i] * b[i]
		na += a[i] * a[i]
		nb += b[i] * b[i]
	}
	if na == 0 || nb == 0 {
		return 0
	}
	return dot / (math.Sqrt(na) * math.Sqrt(nb))
}

// RunSearchTitle performs title search
func RunSearchTitle(query string, k int) error {
	exePath, err := os.Executable()
	if err != nil {
		return err
	}
	exeDir := filepath.Dir(exePath)
	baseDir := filepath.Join(exeDir, "..", "..", "..")
	baseDir, _ = filepath.Abs(baseDir)
	preproc := filepath.Join(baseDir, "data", "preproc")

	ids, titles, _, _, _, _, _, err := LoadLSAResult(preproc)
	if err != nil {
		return err
	}

	// Simple substring matching on titles
	type pair struct {
		idx   int
		score float64
	}
	var results []pair

	query_lower := strings.ToLower(query)
	for i, title := range titles {
		if strings.Contains(strings.ToLower(title), query_lower) {
			score := float64(len(query)) / float64(len(title))
			results = append(results, pair{idx: i, score: score})
		}
	}

	// Sort by score descending
	sort.Slice(results, func(i, j int) bool {
		return results[i].score > results[j].score
	})

	// Output JSON - return ALL results, not limited to k
	matches := make([]TextSearchMatch, len(results))
	for i := 0; i < len(results); i++ {
		idx := results[i].idx
		matches[i] = TextSearchMatch{
			ID:         ids[idx],
			Similarity: results[i].score,
		}
	}

	output := map[string]interface{}{
		"matches": matches,
	}
	enc := json.NewEncoder(os.Stdout)
	return enc.Encode(output)
}

// RunSearchTopic performs topic search using LSA projection
func RunSearchTopic(query string, k int) error {
	exePath, err := os.Executable()
	if err != nil {
		return err
	}
	exeDir := filepath.Dir(exePath)
	baseDir := filepath.Join(exeDir, "..", "..", "..")
	baseDir, _ = filepath.Abs(baseDir)
	preproc := filepath.Join(baseDir, "data", "preproc")

	ids, _, listKata, idf, U, sigma, D, err := LoadLSAResult(preproc)
	if err != nil {
		return err
	}

	// Build term index
	termIndex := make(map[string]int, len(listKata))
	for i, t := range listKata {
		termIndex[t] = i
	}

	// Tokenize and process query
	tokens := PreprocessText(query)

	// Build TF vector for query
	M := len(listKata)
	counts := make(map[int]float64)
	var total float64
	for _, tok := range tokens {
		if idx, ok := termIndex[tok]; ok {
			counts[idx]++
			total++
		}
	}

	// Build TF-IDF vector
	qTFIDF := make([]float64, M)
	if total > 0 {
		for idx, c := range counts {
			tf := c / total
			if idx >= 0 && idx < len(idf) {
				qTFIDF[idx] = tf * idf[idx]
			}
		}
	}

	// Project to LSA space: q^T @ U / sigma
	kk := len(U[0])
	qk := make([]float64, kk)
	for m := 0; m < M; m++ {
		v := qTFIDF[m]
		if v == 0 {
			continue
		}
		for j := 0; j < kk; j++ {
			qk[j] += v * U[m][j]
		}
	}
	for j := 0; j < kk; j++ {
		s := sigma[j]
		if s == 0 {
			s = 1e-12
		}
		qk[j] /= s
	}

	// Compute cosine similarity against documents
	type pair struct {
		idx   int
		score float64
	}
	var results []pair
	for i := 0; i < len(D); i++ {
		score := CosineSimilarityDouble(D[i], qk)
		results = append(results, pair{idx: i, score: score})
	}

	// Sort by score descending
	sort.Slice(results, func(i, j int) bool {
		return results[i].score > results[j].score
	})

	if k > len(results) {
		k = len(results)
	}

	// Output JSON
	matches := make([]TextSearchMatch, k)
	for i := 0; i < k; i++ {
		idx := results[i].idx
		matches[i] = TextSearchMatch{
			ID:         ids[idx],
			Similarity: results[i].score,
		}
	}

	output := map[string]interface{}{
		"matches": matches,
	}
	enc := json.NewEncoder(os.Stdout)
	return enc.Encode(output)
}

// RunSearchQuery performs recommendation search (similar books to given book)
func RunSearchQuery(bookID string, k int) error {
	exePath, err := os.Executable()
	if err != nil {
		return err
	}
	exeDir := filepath.Dir(exePath)
	baseDir := filepath.Join(exeDir, "..", "..", "..")
	baseDir, _ = filepath.Abs(baseDir)
	preproc := filepath.Join(baseDir, "data", "preproc")

	ids, _, _, _, _, _, D, err := LoadLSAResult(preproc)
	if err != nil {
		return err
	}

	// Find query document by ID
	query_idx := -1
	for i, id := range ids {
		if id == bookID {
			query_idx = i
			break
		}
	}

	if query_idx == -1 {
		output := map[string]interface{}{"matches": []TextSearchMatch{}}
		enc := json.NewEncoder(os.Stdout)
		return enc.Encode(output)
	}

	// Get query vector
	q_vec := D[query_idx]

	// Compute similarities with other documents
	type pair struct {
		idx   int
		score float64
	}
	var results []pair
	for i := 0; i < len(D); i++ {
		if i != query_idx { // Skip self
			score := CosineSimilarityDouble(D[i], q_vec)
			results = append(results, pair{idx: i, score: score})
		}
	}

	// Sort by score descending
	sort.Slice(results, func(i, j int) bool {
		return results[i].score > results[j].score
	})

	if k > len(results) {
		k = len(results)
	}

	// Output JSON
	matches := make([]TextSearchMatch, k)
	for i := 0; i < k; i++ {
		idx := results[i].idx
		matches[i] = TextSearchMatch{
			ID:         ids[idx],
			Similarity: results[i].score,
		}
	}

	output := map[string]interface{}{
		"matches": matches,
	}
	enc := json.NewEncoder(os.Stdout)
	return enc.Encode(output)
}
