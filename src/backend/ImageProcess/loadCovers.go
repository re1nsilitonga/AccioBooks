package main

import (
	"bufio"
	"encoding/binary"
	"encoding/json"
	"fmt"
	"image"
	"image/jpeg"
	"math"
	"os"
	"path/filepath"
	"sync"

	_ "image/gif"
	_ "image/png"
)

type BookMeta struct {
	Cover string `json:"cover"`
}

type ImageItem struct {
	ID   string
	Path string
}

// LoadGambar membaca JSON dan mengembalikan daftar path gambar
func LoadGambar(jsonPath, coversPath string) ([]ImageItem, error) {
	data, err := os.ReadFile(jsonPath)
	if err != nil {
		return nil, fmt.Errorf("gagal membaca JSON: %w", err)
	}

	var mapper map[string]BookMeta
	if err := json.Unmarshal(data, &mapper); err != nil {
		return nil, fmt.Errorf("gagal parse JSON: %w", err)
	}

	var items []ImageItem
	for bookID, meta := range mapper {
		coverName := filepath.Base(meta.Cover)
		coverPath := filepath.Join(coversPath, coverName)

		if _, err := os.Stat(coverPath); err == nil {
			items = append(items, ImageItem{ID: bookID, Path: coverPath})
		}
	}

	fmt.Printf("Berhasil Load %d Cover Buku dari %s\n", len(items), coversPath)
	return items, nil
}

// GrayScale mengkonversi gambar ke grayscale dan mengembalikan vektor 1D
func GrayScale(path string) ([]float32, error) {
	file, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer file.Close()

	img, _, err := image.Decode(file)
	if err != nil {
		return nil, err
	}

	bounds := img.Bounds()
	width, height := bounds.Max.X, bounds.Max.Y
	gray := make([]float32, width*height)

	idx := 0
	for y := 0; y < height; y++ {
		for x := 0; x < width; x++ {
			r, g, b, _ := img.At(x, y).RGBA()
			// Konversi ke float32 [0-255]
			rf := float32(r >> 8)
			gf := float32(g >> 8)
			bf := float32(b >> 8)

			// Luminance formula
			grayVal := 0.2126*rf + 0.7152*gf + 0.0722*bf
			gray[idx] = grayVal
			idx++
		}
	}

	return gray, nil
}

// MatriksKolom membuat matriks dari array gambar dengan paralelisasi
func MatriksKolom(items []ImageItem, workers int) ([]string, [][]float32, error) {
	numImages := len(items)
	if numImages == 0 {
		return nil, nil, fmt.Errorf("tidak ada gambar yang berhasil dimuat")
	}

	ids := make([]string, numImages)
	vectors := make([][]float32, numImages)
	
	// Channel untuk task dan result
	type task struct {
		idx  int
		item ImageItem
	}
	
	type result struct {
		idx    int
		vector []float32
		err    error
	}

	tasks := make(chan task, numImages)
	results := make(chan result, numImages)

	// Worker pool
	var wg sync.WaitGroup
	for w := 0; w < workers; w++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for t := range tasks {
				vec, err := GrayScale(t.item.Path)
				results <- result{idx: t.idx, vector: vec, err: err}
			}
		}()
	}

	// Kirim tasks
	go func() {
		for i, item := range items {
			tasks <- task{idx: i, item: item}
		}
		close(tasks)
	}()

	// Tutup results channel setelah semua worker selesai
	go func() {
		wg.Wait()
		close(results)
	}()

	// Kumpulkan results
	for res := range results {
		if res.err != nil {
			fmt.Printf("Gagal memproses gambar index %d: %v\n", res.idx, res.err)
			continue
		}
		ids[res.idx] = items[res.idx].ID
		vectors[res.idx] = res.vector
	}

	// Cek dimensi
	if len(vectors) > 0 && len(vectors[0]) > 0 {
		fmt.Printf("Jumlah gambar: %d\n", len(vectors))
		fmt.Printf("Dimensi tiap vektor: %d\n", len(vectors[0]))
	}

	return ids, vectors, nil
}

// SaveImage menyimpan array float32 sebagai gambar (untuk debugging)
func SaveImage(data []float32, width, height int, outputPath string) error {
	// Normalize ke 0-255
	minVal, maxVal := data[0], data[0]
	for _, v := range data {
		if v < minVal {
			minVal = v
		}
		if v > maxVal {
			maxVal = v
		}
	}

	img := image.NewGray(image.Rect(0, 0, width, height))
	for i, v := range data {
		normalized := uint8(((v - minVal) / (maxVal - minVal)) * 255)
		img.Pix[i] = normalized
	}

	file, err := os.Create(outputPath)
	if err != nil {
		return err
	}
	defer file.Close()

	return jpeg.Encode(file, img, &jpeg.Options{Quality: 90})
}

// LoadImageForQuery membaca dan mengkonversi query image ke grayscale
func LoadImageForQuery(path string) ([]float32, error) {
	return GrayScale(path)
}

// CacheVectors menyimpan dan memuat cache vektor grayscale untuk mempercepat rerun
func CacheVectors(cachePath string, ids []string, vectors [][]float32) error {
	f, err := os.Create(cachePath)
	if err != nil {
		return err
	}
	defer f.Close()
	w := bufio.NewWriter(f)

	// tulis header: numImages, vecLen
	if len(vectors) == 0 {
		return fmt.Errorf("no vectors to cache")
	}
	numImages := len(vectors)
	vecLen := len(vectors[0])
	fmt.Fprintf(w, "%d %d\n", numImages, vecLen)

	// tulis ids satu per baris
	for _, id := range ids {
		fmt.Fprintln(w, id)
	}

	// tulis data binary float32
	for i := 0; i < numImages; i++ {
		for j := 0; j < vecLen; j++ {
			b := float32ToBytes(vectors[i][j])
			if _, err := w.Write(b); err != nil {
				return err
			}
		}
	}
	return w.Flush()
}

func LoadCachedVectors(cachePath string) ([]string, [][]float32, error) {
	f, err := os.Open(cachePath)
	if err != nil {
		return nil, nil, err
	}
	defer f.Close()
	r := bufio.NewReader(f)

	var numImages, vecLen int
	if _, err := fmt.Fscanf(r, "%d %d\n", &numImages, &vecLen); err != nil {
		return nil, nil, err
	}

	ids := make([]string, numImages)
	for i := 0; i < numImages; i++ {
		line, err := r.ReadString('\n')
		if err != nil {
			return nil, nil, err
		}
		ids[i] = line[:len(line)-1]
	}

	vectors := make([][]float32, numImages)
	for i := 0; i < numImages; i++ {
		vectors[i] = make([]float32, vecLen)
		for j := 0; j < vecLen; j++ {
			b := make([]byte, 4)
			if _, err := r.Read(b); err != nil {
				return nil, nil, err
			}
			vectors[i][j] = bytesToFloat32(b)
		}
	}
	return ids, vectors, nil
}

// Helper: convert 4 bytes (little-endian) to float32
func bytesToFloat32(b []byte) float32 {
	bits := binary.LittleEndian.Uint32(b)
	return math.Float32frombits(bits)
}
