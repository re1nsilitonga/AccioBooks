package main

import (
	"bufio"
	"encoding/binary"
	"encoding/json"
	"errors"
	"fmt"
	"image"
	_ "image/jpeg"
	_ "image/png"
	"math"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
)

// LoadPCAResult loads PCA results from preproc directory
func LoadPCAResult(preproc string) (mean []float32, Uk [][]float32, coeffs [][]float32, ids []string, err error) {
	// Load mean
	meanBytes, err := os.ReadFile(filepath.Join(preproc, "image_mean.npy"))
	if err != nil {
		return
	}
	if len(meanBytes)%4 != 0 {
		err = errors.New("invalid mean length")
		return
	}
	n := len(meanBytes) / 4
	mean = make([]float32, n)
	for i := 0; i < n; i++ {
		bits := binary.LittleEndian.Uint32(meanBytes[i*4 : (i+1)*4])
		mean[i] = math.Float32frombits(bits)
	}

	// Load Uk
	ukFile, err := os.Open(filepath.Join(preproc, "Uk.npy"))
	if err != nil {
		return
	}
	defer ukFile.Close()
	rd := bufio.NewReader(ukFile)
	header, _ := rd.ReadString('\n')
	parts := strings.Fields(strings.TrimSpace(header))
	d, _ := strconv.Atoi(parts[0])
	kk, _ := strconv.Atoi(parts[1])

	ukData, _ := os.ReadFile(filepath.Join(preproc, "Uk.npy"))
	offset := len(header)
	bin := ukData[offset:]
	if len(bin) != d*kk*4 {
		err = errors.New("invalid Uk binary length")
		return
	}
	Uk = make([][]float32, d)
	for i := 0; i < d; i++ {
		row := make([]float32, kk)
		for j := 0; j < kk; j++ {
			idx := (i*kk + j) * 4
			bits := binary.LittleEndian.Uint32(bin[idx : idx+4])
			row[j] = math.Float32frombits(bits)
		}
		Uk[i] = row
	}

	// Load coeffs
	coeffsFile, err := os.Open(filepath.Join(preproc, "image_coeffs.npy"))
	if err != nil {
		return
	}
	defer coeffsFile.Close()
	rd = bufio.NewReader(coeffsFile)
	header, _ = rd.ReadString('\n')
	parts = strings.Fields(strings.TrimSpace(header))
	N, _ := strconv.Atoi(parts[0])
	kk, _ = strconv.Atoi(parts[1])

	coeffsData, _ := os.ReadFile(filepath.Join(preproc, "image_coeffs.npy"))
	offset = len(header)
	bin = coeffsData[offset:]
	if len(bin) != N*kk*4 {
		err = errors.New("invalid coeffs binary length")
		return
	}
	coeffs = make([][]float32, N)
	for i := 0; i < N; i++ {
		row := make([]float32, kk)
		for j := 0; j < kk; j++ {
			idx := (i*kk + j) * 4
			bits := binary.LittleEndian.Uint32(bin[idx : idx+4])
			row[j] = math.Float32frombits(bits)
		}
		coeffs[i] = row
	}

	// Load IDs
	idsJSON, err := os.ReadFile(filepath.Join(preproc, "image_ids.json"))
	if err != nil {
		return
	}
	if err = json.Unmarshal(idsJSON, &ids); err != nil {
		return
	}

	return
}

// GreyScale converts image to grayscale
func GreyScale(imgPath string) ([]float32, error) {
	file, err := os.Open(imgPath)
	if err != nil {
		return nil, err
	}
	defer file.Close()

	imgData, _, err := image.Decode(file)
	if err != nil {
		return nil, err
	}

	bounds := imgData.Bounds()
	w := bounds.Max.X - bounds.Min.X
	h := bounds.Max.Y - bounds.Min.Y

	vec := make([]float32, w*h)
	idx := 0
	for y := bounds.Min.Y; y < bounds.Max.Y; y++ {
		for x := bounds.Min.X; x < bounds.Max.X; x++ {
			r, g, b, _ := imgData.At(x, y).RGBA()
			// Convert to 0-255 range
			rr := uint8(r >> 8)
			gg := uint8(g >> 8)
			bb := uint8(b >> 8)
			// Luminance formula
			gray := 0.2126*float32(rr) + 0.7152*float32(gg) + 0.0722*float32(bb)
			vec[idx] = gray
			idx++
		}
	}

	return vec, nil
}

// CosineSimilarity computes cosine similarity
func CosineSimilarity(a, b []float32) float32 {
	if len(a) != len(b) {
		return 0
	}
	var dot, na, nb float32
	for i := 0; i < len(a); i++ {
		dot += a[i] * b[i]
		na += a[i] * a[i]
		nb += b[i] * b[i]
	}
	if na == 0 || nb == 0 {
		return 0
	}
	return dot / (float32(math.Sqrt(float64(na))) * float32(math.Sqrt(float64(nb))))
}

// ImageSearchMatch represents a search result
type ImageSearchMatch struct {
	ID         string  `json:"id"`
	Similarity float32 `json:"similarity"`
}

// RunImageSearch performs image search
func RunImageSearch(queryImagePath string, k int) error {
	exePath, err := os.Executable()
	if err != nil {
		return err
	}
	exeDir := filepath.Dir(exePath)
	baseDir := filepath.Join(exeDir, "..", "..", "..")
	baseDir, _ = filepath.Abs(baseDir)
	preproc := filepath.Join(baseDir, "data", "preproc")

	mean, Uk, coeffs, ids, err := LoadPCAResult(preproc)
	if err != nil {
		return fmt.Errorf("failed to load PCA results: %w", err)
	}

	// Load and process query image
	q, err := GreyScale(queryImagePath)
	if err != nil {
		return fmt.Errorf("failed to load query image: %w", err)
	}

	// Center query
	if len(q) != len(mean) {
		return errors.New("query image dimension mismatch")
	}
	for i := 0; i < len(q); i++ {
		q[i] -= mean[i]
	}

	// Project query to PCA space: q_coeff = Uk^T @ q
	kk := len(Uk[0]) // number of components
	q_coeff := make([]float32, kk)
	for j := 0; j < kk; j++ {
		var sum float32
		for i := 0; i < len(q); i++ {
			sum += Uk[i][j] * q[i]
		}
		q_coeff[j] = sum
	}

	// Compute similarities
	type pair struct {
		idx   int
		score float32
	}
	results := make([]pair, len(coeffs))
	for i := 0; i < len(coeffs); i++ {
		score := CosineSimilarity(q_coeff, coeffs[i])
		results[i] = pair{idx: i, score: score}
	}

	// Sort by score descending
	sort.Slice(results, func(i, j int) bool {
		return results[i].score > results[j].score
	})

	if k > len(results) {
		k = len(results)
	}

	// Output JSON
	matches := make([]ImageSearchMatch, k)
	for i := 0; i < k; i++ {
		idx := results[i].idx
		matches[i] = ImageSearchMatch{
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
