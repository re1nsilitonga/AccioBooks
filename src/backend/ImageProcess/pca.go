package main

import (
	"fmt"
	"math"
	"math/rand"
	"runtime"
	"sync"

	"gonum.org/v1/gonum/mat"
)

// ModifiedGramSchmidt melakukan QR decomposition dengan Modified Gram-Schmidt
func ModifiedGramSchmidt(A *mat.Dense) (*mat.Dense, *mat.Dense) {
	m, n := A.Dims()
	Q := mat.DenseCopyOf(A)
	R := mat.NewDense(n, n, nil)

	for j := 0; j < n; j++ {
		// Hitung norma kolom j
		colJ := mat.Col(nil, j, Q)
		norm := normVector(colJ)
		R.Set(j, j, norm)

		// Cek singularitas
		if norm < 1e-15 {
			// Set sisa kolom Q dan R ke nol
			for jj := j; jj < n; jj++ {
				for i := 0; i < m; i++ {
					Q.Set(i, jj, 0)
				}
				for ii := j; ii < n; ii++ {
					R.Set(jj, ii, 0)
				}
			}
			break
		}

		// Normalisasi kolom j
		for i := 0; i < m; i++ {
			Q.Set(i, j, Q.At(i, j)/norm)
		}

		// Orthogonalisasi sisa kolom
		for i := j + 1; i < n; i++ {
			colJNorm := mat.Col(nil, j, Q)
			colI := mat.Col(nil, i, Q)
			
			// Hitung proyeksi
			proj := dotProduct(colJNorm, colI)
			R.Set(j, i, proj)

			// Substraksi proyeksi
			for row := 0; row < m; row++ {
				Q.Set(row, i, Q.At(row, i)-proj*Q.At(row, j))
			}
		}
	}

	return Q, R
}

// SimultaneousPowerIteration menghitung k eigenvalues dan eigenvectors terbesar
// SimultaneousPowerIteration dihapus: akan digantikan oleh Randomized SVD untuk performa lebih baik

// PCACovers melakukan PCA pada matriks gambar
func PCACovers(MatriksGambar [][]float32, k int) ([]float32, *mat.Dense, [][]float32, []float64) {
	d := len(MatriksGambar[0])
	N := len(MatriksGambar)

	fmt.Printf("PCA: d=%d, N=%d, k=%d\n", d, N, k)

	// 1. Hitung mean vector (paralel)
	meanVector := make([]float32, d)
	var wg sync.WaitGroup
	numWorkers := runtime.NumCPU()
	chunkSize := (d + numWorkers - 1) / numWorkers

	for w := 0; w < numWorkers; w++ {
		start := w * chunkSize
		end := start + chunkSize
		if end > d {
			end = d
		}

		wg.Add(1)
		go func(s, e int) {
			defer wg.Done()
			for i := s; i < e; i++ {
				sum := float32(0)
				for j := 0; j < N; j++ {
					sum += MatriksGambar[j][i]
				}
				meanVector[i] = sum / float32(N)
			}
		}(start, end)
	}
	wg.Wait()

	// 2. Buat matriks sentral (X - mean) (paralel)
	centralMatrix := make([][]float32, N)
	for i := range centralMatrix {
		centralMatrix[i] = make([]float32, d)
	}

	for w := 0; w < numWorkers; w++ {
		start := w * chunkSize
		end := start + chunkSize
		if end > d {
			end = d
		}

		wg.Add(1)
		go func(s, e int) {
			defer wg.Done()
			for i := s; i < e; i++ {
				for j := 0; j < N; j++ {
					centralMatrix[j][i] = MatriksGambar[j][i] - meanVector[i]
				}
			}
		}(start, end)
	}
	wg.Wait()

	// 3. Randomized SVD: cepat untuk top-k
	// Konversi ke mat.Dense (d x N)
	XcData := make([]float64, d*N)
	for j := 0; j < N; j++ {
		for i := 0; i < d; i++ {
			XcData[i*N+j] = float64(centralMatrix[j][i])
		}
	}
	Xc := mat.NewDense(d, N, XcData)

	// Oversampling dan power iterations
	p := 10
	q := 1
	l := k + p

	// Omega (N x l)
	OmegaData := make([]float64, N*l)
	for i := range OmegaData {
		OmegaData[i] = rand.NormFloat64()
	}
	Omega := mat.NewDense(N, l, OmegaData)

	// Y = Xc * Omega (d x l)
	var Y mat.Dense
	Y.Mul(Xc, Omega)

	// Power iterations
	for t := 0; t < q; t++ {
		var tmp mat.Dense
		tmp.Mul(Xc.T(), &Y) // (N x l)
		Y.Mul(Xc, &tmp)     // (d x l)
	}

	// Q via QR
	Q, _ := ModifiedGramSchmidt(&Y)

	// B = Q^T * Xc (l x N)
	var B mat.Dense
	B.Mul(Q.T(), Xc)

	// BB^T (l x l)
	var BBt mat.Dense
	BBt.Mul(&B, B.T())

	// Approximate top-k eigenvectors of BBt via iterations
	WInit := mat.NewDense(l, k, nil)
	for i := 0; i < l*k; i++ {
		WInit.Set(i/k, i%k, rand.Float64())
	}
	W, _ := ModifiedGramSchmidt(WInit)

	for t := 0; t < 50; t++ {
		var Z mat.Dense
		Z.Mul(&BBt, W)
		W, _ = ModifiedGramSchmidt(&Z)
	}

	// Eigenvalues approx
	var T mat.Dense
	var tmp2 mat.Dense
	tmp2.Mul(&BBt, W)
	T.Mul(W.T(), &tmp2)

	eigenvalues := make([]float64, k)
	for i := 0; i < k; i++ {
		v := T.At(i, i)
		if v < 1e-12 {
			v = 1e-12
		}
		eigenvalues[i] = v
	}

	// Uk = Q * U_b (pakai W sebagai U_b approx)
	UkData := make([]float64, d*k)
	for i := 0; i < k; i++ {
		colUb := mat.Col(nil, i, W)
		for row := 0; row < d; row++ {
			sum := 0.0
			for c := 0; c < l; c++ {
				sum += Q.At(row, c) * colUb[c]
			}
			UkData[row*k+i] = sum
		}
		// normalize
		ns := 0.0
		for row := 0; row < d; row++ {
			ns += UkData[row*k+i] * UkData[row*k+i]
		}
		ns = math.Sqrt(ns)
		if ns > 0 {
			for row := 0; row < d; row++ {
				UkData[row*k+i] /= ns
			}
		}
	}

	Uk := mat.NewDense(d, k, UkData)

	fmt.Println("Menghitung koefisien...")

	// 6. Hitung koefisien: coeff = Uk^T * Xc (paralel)
	coefficients := make([][]float32, N)
	for i := range coefficients {
		coefficients[i] = make([]float32, k)
	}

	for w := 0; w < numWorkers; w++ {
		start := w * (N / numWorkers)
		end := start + (N / numWorkers)
		if w == numWorkers-1 {
			end = N
		}

		wg.Add(1)
		go func(s, e int) {
			defer wg.Done()
			for col := s; col < e; col++ {
				for row := 0; row < k; row++ {
					sum := 0.0
					for i := 0; i < d; i++ {
						sum += Uk.At(i, row) * float64(centralMatrix[col][i])
					}
					coefficients[col][row] = float32(sum)
				}
			}
		}(start, end)
	}
	wg.Wait()

	fmt.Println("PCA selesai!")

	return meanVector, Uk, coefficients, eigenvalues
}

// Helper functions

func normVector(v []float64) float64 {
	sum := 0.0
	for _, val := range v {
		sum += val * val
	}
	return math.Sqrt(sum)
}

func dotProduct(a, b []float64) float64 {
	sum := 0.0
	for i := range a {
		sum += a[i] * b[i]
	}
	return sum
}

func sortDescending(vals []float64) []int {
	indices := make([]int, len(vals))
	for i := range indices {
		indices[i] = i
	}

	// Simple bubble sort (cukup untuk k kecil)
	for i := 0; i < len(vals); i++ {
		for j := i + 1; j < len(vals); j++ {
			if vals[indices[j]] > vals[indices[i]] {
				indices[i], indices[j] = indices[j], indices[i]
			}
		}
	}

	return indices
}

// parallelMatMul melakukan perkalian matriks A*B secara paralel
func parallelMatMul(A, B, result *mat.Dense) {
	m, n := A.Dims()
	_, p := B.Dims()

	numWorkers := runtime.NumCPU()
	chunkSize := (m + numWorkers - 1) / numWorkers

	var wg sync.WaitGroup
	for w := 0; w < numWorkers; w++ {
		start := w * chunkSize
		end := start + chunkSize
		if end > m {
			end = m
		}

		wg.Add(1)
		go func(s, e int) {
			defer wg.Done()
			for i := s; i < e; i++ {
				for j := 0; j < p; j++ {
					sum := 0.0
					for k := 0; k < n; k++ {
						sum += A.At(i, k) * B.At(k, j)
					}
					result.Set(i, j, sum)
				}
			}
		}(start, end)
	}
	wg.Wait()
}
