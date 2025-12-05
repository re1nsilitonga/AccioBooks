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

// RandomizedLSA performs LSA using randomized algorithm (like PCA in ImageProcess)
// Returns U (M x k), sigma (k), V (D x k)
func RandomizedLSA(tfidf map[int]map[int]float64, M, D, k int) (*mat.Dense, []float64, *mat.Dense) {
	fmt.Println("   Randomized LSA algorithm...")
	
	numWorkers := runtime.NumCPU()
	var wg sync.WaitGroup
	
	// Hyperparameters (balanced for quality and speed)
	l := k + 10  // Moderate oversampling
	if l > D {
		l = D
	}
	if l > 100 {  // Cap for performance
		l = 100
	}
	q := 2  // Two power iterations for better accuracy
	
	fmt.Printf("   k=%d, l=%d (oversampling), q=%d (power iter)\\n", k, l, q)
	
	// 1. Generate random matrix Omega (D x l)
	OmegaData := make([]float64, D*l)
	for i := range OmegaData {
		OmegaData[i] = rand.NormFloat64()
	}
	Omega := mat.NewDense(D, l, OmegaData)
	
	// 2. Y = A * Omega (M x l) where A is TF-IDF matrix (M x D)
	fmt.Println("   Computing Y = A * Omega...")
	Y := mat.NewDense(M, l, nil)
	
	chunkSize := (M + numWorkers - 1) / numWorkers
	for w := 0; w < numWorkers; w++ {
		start := w * chunkSize
		end := start + chunkSize
		if end > M {
			end = M
		}
		
		wg.Add(1)
		go func(s, e int) {
			defer wg.Done()
			for row := s; row < e; row++ {
				for col := 0; col < l; col++ {
					sum := 0.0
					if tfidf[row] != nil {
						for docIdx, val := range tfidf[row] {
							sum += val * Omega.At(docIdx, col)
						}
					}
					Y.Set(row, col, sum)
				}
			}
		}(start, end)
	}
	wg.Wait()
	
	// 3. Power iterations: Y = (A * A^T)^q * Y
	for t := 0; t < q; t++ {
		fmt.Printf("   Power iteration %d/%d...\\n", t+1, q)
		
		// tmp = A^T * Y (D x l)
		tmp := mat.NewDense(D, l, nil)
		for w := 0; w < numWorkers; w++ {
			start := w * chunkSize
			end := start + chunkSize
			if end > D {
				end = D
			}
			
			wg.Add(1)
			go func(s, e int) {
				defer wg.Done()
				for row := s; row < e; row++ {
					for col := 0; col < l; col++ {
						sum := 0.0
						// Sum over all terms
						for termIdx := 0; termIdx < M; termIdx++ {
							if tfidf[termIdx] != nil && tfidf[termIdx][row] != 0 {
								sum += tfidf[termIdx][row] * Y.At(termIdx, col)
							}
						}
						tmp.Set(row, col, sum)
					}
				}
			}(start, end)
		}
		wg.Wait()
		
		// Y = A * tmp (M x l)
		Y = mat.NewDense(M, l, nil)
		chunkSize2 := (M + numWorkers - 1) / numWorkers
		for w := 0; w < numWorkers; w++ {
			start := w * chunkSize2
			end := start + chunkSize2
			if end > M {
				end = M
			}
			
			wg.Add(1)
			go func(s, e int) {
				defer wg.Done()
				for row := s; row < e; row++ {
					for col := 0; col < l; col++ {
						sum := 0.0
						if tfidf[row] != nil {
							for docIdx, val := range tfidf[row] {
								sum += val * tmp.At(docIdx, col)
							}
						}
						Y.Set(row, col, sum)
					}
				}
			}(start, end)
		}
		wg.Wait()
	}
	
	// 4. QR decomposition: Q, R = qr(Y)
	fmt.Println("   QR decomposition...")
	Q, _ := ModifiedGramSchmidt(Y)
	
	// 5. B = Q^T * A (l x D)
	fmt.Println("   Computing B = Q^T * A...")
	B := mat.NewDense(l, D, nil)
	
	for w := 0; w < numWorkers; w++ {
		start := w * chunkSize
		end := start + chunkSize
		if end > l {
			end = l
		}
		
		wg.Add(1)
		go func(s, e int) {
			defer wg.Done()
			for row := s; row < e; row++ {
				for col := 0; col < D; col++ {
					sum := 0.0
					for termIdx := 0; termIdx < M; termIdx++ {
						if tfidf[termIdx] != nil && tfidf[termIdx][col] != 0 {
							sum += Q.At(termIdx, row) * tfidf[termIdx][col]
						}
					}
					B.Set(row, col, sum)
				}
			}
		}(start, end)
	}
	wg.Wait()
	
	// 6. BB^T (l x l)
	fmt.Println("   Computing BB^T...")
	var BBt mat.Dense
	BBt.Mul(B, B.T())
	
	// 7. Power iteration on BB^T to get top-k eigenvectors
	fmt.Println("   Power iteration for eigenvectors...")
	WInit := mat.NewDense(l, k, nil)
	for i := 0; i < l*k; i++ {
		WInit.Set(i/k, i%k, rand.Float64())
	}
	W, _ := ModifiedGramSchmidt(WInit)
	
	for t := 0; t < 10; t++ {  // Reduced iterations for speed
		var Z mat.Dense
		Z.Mul(&BBt, W)
		W, _ = ModifiedGramSchmidt(&Z)
	}
	
	// 8. Compute approximate eigenvalues
	var T mat.Dense
	var tmp2 mat.Dense
	tmp2.Mul(&BBt, W)
	T.Mul(W.T(), &tmp2)
	
	sigma := make([]float64, k)
	for i := 0; i < k; i++ {
		v := T.At(i, i)
		if v < 1e-12 {
			v = 1e-12
		}
		sigma[i] = math.Sqrt(v)  // Singular values = sqrt(eigenvalues)
	}
	
	// 9. Uk = Q * W
	fmt.Println("   Computing U...")
	UData := make([]float64, M*k)
	for i := 0; i < k; i++ {
		colW := mat.Col(nil, i, W)
		for row := 0; row < M; row++ {
			sum := 0.0
			for c := 0; c < l; c++ {
				sum += Q.At(row, c) * colW[c]
			}
			UData[row*k+i] = sum
		}
		// Normalize
		ns := 0.0
		for row := 0; row < M; row++ {
			ns += UData[row*k+i] * UData[row*k+i]
		}
		ns = math.Sqrt(ns)
		if ns > 0 {
			for row := 0; row < M; row++ {
				UData[row*k+i] /= ns
			}
		}
	}
	U := mat.NewDense(M, k, UData)
	
	// 10. V from B and sigma: V = B^T * W * diag(1/sigma)
	fmt.Println("   Computing V...")
	V := mat.NewDense(D, k, nil)
	
	for w := 0; w < numWorkers; w++ {
		start := w * chunkSize
		end := start + chunkSize
		if end > D {
			end = D
		}
		
		wg.Add(1)
		go func(s, e int) {
			defer wg.Done()
			for row := s; row < e; row++ {
				for col := 0; col < k; col++ {
					sum := 0.0
					for i := 0; i < l; i++ {
						sum += B.At(i, row) * W.At(i, col)
					}
					if sigma[col] > 1e-12 {
						V.Set(row, col, sum/sigma[col])
					}
				}
			}
		}(start, end)
	}
	wg.Wait()
	
	fmt.Printf("   LSA complete: U=%dx%d, sigma=%d, V=%dx%d\\n", M, k, k, D, k)
	
	return U, sigma, V
}
