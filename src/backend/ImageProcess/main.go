package main

import (
	"bufio"
	"encoding/json"
	"fmt"
	"math"
	"os"
	"path/filepath"
	"runtime"
	"strconv"
	"time"

	"gonum.org/v1/gonum/mat"
)

// SimpanPreprocessing menyimpan hasil PCA ke file
func SimpanPreprocessing(ids []string, meanVector []float32, Uk *mat.Dense, coeffs [][]float32, eigenvalues []float64, folderSimpan string) error {
	// Buat folder jika belum ada
	if err := os.MkdirAll(folderSimpan, 0755); err != nil {
		return fmt.Errorf("gagal membuat folder: %w", err)
	}

	// Simpan image_ids.json
	idsFile, err := os.Create(filepath.Join(folderSimpan, "image_ids.json"))
	if err != nil {
		return err
	}
	defer idsFile.Close()

	bw := bufio.NewWriter(idsFile)
	if err := json.NewEncoder(bw).Encode(ids); err != nil {
		return err
	}
	bw.Flush()

	// Simpan image_mean.npy (format sederhana: binary float32)
	meanFile, err := os.Create(filepath.Join(folderSimpan, "image_mean.npy"))
	if err != nil {
		return err
	}
	defer meanFile.Close()
	if err := saveBinaryFloat32(meanFile, meanVector); err != nil {
		return err
	}

	// Simpan Uk.npy
	d, k := Uk.Dims()
	ukData := make([]float32, d*k)
	for i := 0; i < d; i++ {
		for j := 0; j < k; j++ {
			ukData[i*k+j] = float32(Uk.At(i, j))
		}
	}

	ukFile, err := os.Create(filepath.Join(folderSimpan, "Uk.npy"))
	if err != nil {
		return err
	}
	defer ukFile.Close()

	// Simpan dimensi
	bwUk := bufio.NewWriter(ukFile)
	fmt.Fprintf(bwUk, "%d %d\n", d, k)
	if err := saveBinaryFloat32Writer(bwUk, ukData); err != nil {
		return err
	}
	bwUk.Flush()

	// Simpan image_coeffs.npy
	coeffsFile, err := os.Create(filepath.Join(folderSimpan, "image_coeffs.npy"))
	if err != nil {
		return err
	}
	defer coeffsFile.Close()

	// Flatten coeffs
	N := len(coeffs)
	kk := len(coeffs[0])
	coeffsFlat := make([]float32, N*kk)
	for i := 0; i < N; i++ {
		for j := 0; j < kk; j++ {
			coeffsFlat[i*kk+j] = coeffs[i][j]
		}
	}

	bwC := bufio.NewWriter(coeffsFile)
	fmt.Fprintf(bwC, "%d %d\n", N, kk)
	if err := saveBinaryFloat32Writer(bwC, coeffsFlat); err != nil {
		return err
	}
	bwC.Flush()

	// Simpan eigenvalues.npy
	evalFile, err := os.Create(filepath.Join(folderSimpan, "eigenvalues.npy"))
	if err != nil {
		return err
	}
	defer evalFile.Close()

	evalFloat32 := make([]float32, len(eigenvalues))
	for i, v := range eigenvalues {
		evalFloat32[i] = float32(v)
	}

	bwE := bufio.NewWriter(evalFile)
	if err := saveBinaryFloat32Writer(bwE, evalFloat32); err != nil {
		return err
	}
	bwE.Flush()

	fmt.Printf("Berhasil menyimpan semua hasil PCA ke %s\n", folderSimpan)
	return nil
}

// saveBinaryFloat32 menyimpan array float32 dalam format binary
func saveBinaryFloat32(file *os.File, data []float32) error {
	for _, v := range data {
		if err := writeFloat32(file, v); err != nil {
			return err
		}
	}
	return nil
}

func saveBinaryFloat32Writer(w *bufio.Writer, data []float32) error {
	for _, v := range data {
		if _, err := w.Write(float32ToBytes(v)); err != nil {
			return err
		}
	}
	return nil
}

// writeFloat32 menulis satu float32 ke file
func writeFloat32(file *os.File, v float32) error {
	bytes := float32ToBytes(v)
	_, err := file.Write(bytes)
	return err
}

// float32ToBytes mengkonversi float32 ke byte array (little-endian)
func float32ToBytes(f float32) []byte {
	bits := math.Float32bits(f)
	bytes := make([]byte, 4)
	bytes[0] = byte(bits)
	bytes[1] = byte(bits >> 8)
	bytes[2] = byte(bits >> 16)
	bytes[3] = byte(bits >> 24)
	return bytes
}

// Preprocessing adalah pipeline utama preprocessing
func Preprocessing(jsonPath, coversPath, savePath string, k int) error {
	fmt.Println("========================================")
	fmt.Println("===== MEMULAI PREPROCESSING GAMBAR =====")
	fmt.Println("========================================")

	startTotal := time.Now()

	// 1. Load dataset
	fmt.Println("\n[STEP 1] Memuat dataset...")
	start := time.Now()
	items, err := LoadGambar(jsonPath, coversPath)
	if err != nil {
		return fmt.Errorf("gagal load gambar: %w", err)
	}
	fmt.Printf("Jumlah cover berhasil dimuat: %d (%.2fs)\n", len(items), time.Since(start).Seconds())

	// 2. Buat matriks kolom dengan paralelisasi
	fmt.Println("\n[STEP 2] Membuat matriks kolom gambar (paralel)...")
	start = time.Now()
	numWorkers := runtime.NumCPU()
	fmt.Printf("Menggunakan %d CPU cores untuk paralelisasi\n", numWorkers)

	ids, vectors, err := MatriksKolom(items, numWorkers)
	if err != nil {
		return fmt.Errorf("gagal membuat matriks: %w", err)
	}
	fmt.Printf("Matriks gambar: %d x %d (%.2fs)\n", len(vectors), len(vectors[0]), time.Since(start).Seconds())

	// 3. PCA
	fmt.Println("\n[STEP 3] Menghitung PCA...")
	start = time.Now()
	meanVector, Uk, coeffs, eigenvalues := PCACovers(vectors, k)
	d, kk := Uk.Dims()
	fmt.Printf("Uk shape: %d x %d\n", d, kk)
	fmt.Printf("Koefisien shape: %d x %d\n", len(coeffs), len(coeffs[0]))
	fmt.Printf("Eigenvalues[:10]: %v\n", eigenvalues[:min(10, len(eigenvalues))])
	fmt.Printf("PCA selesai (%.2fs)\n", time.Since(start).Seconds())

	// 4. Simpan hasil
	fmt.Println("\n[STEP 4] Menyimpan semua output PCA...")
	start = time.Now()
	if err := SimpanPreprocessing(ids, meanVector, Uk, coeffs, eigenvalues, savePath); err != nil {
		return fmt.Errorf("gagal menyimpan: %w", err)
	}
	fmt.Printf("Simpan selesai (%.2fs)\n", time.Since(start).Seconds())

	fmt.Println("\n==========================================")
	fmt.Printf("  PREPROCESSING SELESAI (%.2fs total)\n", time.Since(startTotal).Seconds())
	fmt.Println("==========================================")

	return nil
}

func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}

func main() {
	// Subcommand: search-image <queryImagePath> [k]
	if len(os.Args) > 1 && os.Args[1] == "search-image" {
		if len(os.Args) < 3 {
			fmt.Println(`{"matches":[],"error":"usage: search-image <path> [k]"}`)
			return
		}
		queryPath := os.Args[2]
		k := 5
		if len(os.Args) >= 4 {
			if vv, err := strconv.Atoi(os.Args[3]); err == nil && vv > 0 {
				k = vv
			}
		}
		if err := RunImageSearch(queryPath, k); err != nil {
			fmt.Printf(`{"matches":[],"error":"%s"}`+"\n", err.Error())
		}
		return
	}

	baseDir := filepath.Join("..", "..", "..")
	jsonPath := filepath.Join(baseDir, "data", "books.json")
	coversPath := filepath.Join(baseDir, "data", "covers")
	savePath := filepath.Join(baseDir, "data", "preproc")

	// Preprocessing only
	k := 50
	if err := Preprocessing(jsonPath, coversPath, savePath, k); err != nil {
		fmt.Fprintf(os.Stderr, "ERROR: %v\n", err)
		os.Exit(1)
	}
}
