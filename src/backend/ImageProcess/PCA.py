from pathlib import Path
from PIL import Image
import numpy as np

# ============================================================
# 1. QR Decomposition
# ============================================================
def modifiedGramSchmidt(A: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    m, n = A.shape
    Q = A.copy().astype(float) # Matriks Q awal (sama seperti Z dalam power iteration)
    R = np.zeros((n, n), dtype=float)

    for j in range(n):
        # Hitung R[j, j] (norma kolom)
        R[j, j] = np.linalg.norm(Q[:, j])
        
        # Cek Singularitas
        if R[j, j] < 1e-15: # Menggunakan ambang batas kecil untuk nol
            # Jika vektor singular, isi R dengan nol dan hentikan
            Q[:, j:] = 0
            R[j, j:] = 0
            break 

        # Normalisasi (Kolom j dari Q menjadi kolom j dari Q ortogonal)
        Q[:, j] /= R[j, j]

        # Orthogonalisasi sisa kolom
        for i in range(j + 1, n):
            # Hitung R[j, i] (koefisien proyeksi)
            R[j, i] = Q[:, j] @ Q[:, i]
            
            # Substraksi Proyeksi (Q[:, i] - R[j, i] * Q[:, j])
            # Ini memastikan Q[:, i] ortogonal terhadap Q[:, j]
            Q[:, i] -= R[j, i] * Q[:, j]
            
    return Q, R

# ============================================================
# 2. METODE BLOCK: Simultaneous Power Iteration
# ============================================================
def simultaneousPowerIteration(A: np.ndarray, k: int, num_iterations: int, toleransi: float=1e-9) -> tuple[np.ndarray, np.ndarray]:
    n = A.shape[0]
    
    # Inisialisasi Q (Menggunakan QR NumPy HANYA untuk mendapatkan matriks ortogonal awal)
    # Jika ini juga dilarang, ganti dengan: Q = modifiedGramSchmidt(np.random.rand(n, k))[0]
    Q = modifiedGramSchmidt(np.random.rand(n, k))[0]
    
    for _ in range(num_iterations):
        Q_prev = Q.copy()

        # 1. Power Step: Z = A * Q
        Z = A @ Q

        # 2. Orthogonalization Step (CUSTOM QR Decomposition)
        # Q menjadi Q_next (vektor eigen yang mendekati), R adalah matriks koefisien.
        Q, R = modifiedGramSchmidt(Z)
        
        # 3. Cek Konvergensi
        # Konvergensi dicek dengan membandingkan sudut antara Q_prev dan Q.
        # Jika korelasi mendekati 1, berarti sudah konvergen.
        korelasi = np.abs(np.diag(Q_prev.T @ Q))
        
        if np.all(korelasi > (1.0 - toleransi)):
            break

    # Setelah konvergen, Q adalah matriks dari k vektor eigen teratas.
    ArrayEigenvektor = Q
    
    # 4. Estimasi Nilai Eigen dari Matriks Rayleigh Quotient H
    # Karena np.linalg.eig dilarang, kita ambil nilai diagonal H = Q.T @ A @ Q.
    # Secara teori, H akan menjadi matriks diagonal setelah konvergensi.
    H = Q.T @ A @ Q
    ArrayEigenvalue = np.diag(H)
    
    # Urutkan hasilnya berdasarkan nilai eigen (Descending)
    urutan = np.argsort(-ArrayEigenvalue)
    ArrayEigenvalue = ArrayEigenvalue[urutan]
    ArrayEigenvektor = ArrayEigenvektor[:, urutan]

    # Pastikan nilai eigen positif (untuk menghindari masalah akar kuadrat)
    ArrayEigenvalue = np.clip(ArrayEigenvalue, 1e-12, None)

    return ArrayEigenvalue, ArrayEigenvektor

# ============================================================
# 3. PROSES PCA/SVD (Menggunakan CUSTOM Metode Block)
# ============================================================
def pcaCovers(MatriksGambar, k):
    d, N = MatriksGambar.shape

    # 1. Hitung vektor mean dan Matriks Sentral
    MeanVektor = np.mean(MatriksGambar, axis=1)
    MatriksSentral = MatriksGambar - MeanVektor[:, None]

    # 2. Small Matrix Trick: M = Xcᵀ Xc  (N × N)
    # Matriks ini adalah matriks kovarians yang ukurannya lebih kecil.
    MatriksKecil = MatriksSentral.T @ MatriksSentral

    # 3. Ambil top-k eigenvalue & eigenvector menggunakan CUSTOM METODE BLOK
    MAX_ITER = 2000
    TOLERANSI = 1e-9
    
    ArrayEigenvalue, ArrayEigenvektor_V = simultaneousPowerIteration(
        MatriksKecil, k, num_iterations=MAX_ITER, toleransi=TOLERANSI
    )
    # ArrayEigenvektor_V adalah V (vektor singular kanan)

    # 4. Bangun Uk (basis eigencover/vektor singular kiri)
    
    # Nilai Singular (Sigma) = Akar Kuadrat dari Eigenvalue
    Sigma = np.sqrt(ArrayEigenvalue) 

    ArrayUk = []
    
    for i in range(len(Sigma)):
        # Hentikan jika nilai singular sudah nol (atau mendekati nol)
        if Sigma[i] < 1e-12:
            break
            
        v = ArrayEigenvektor_V[:, i]
        sigma = Sigma[i]

        # Hitung U (vektor singular kiri) menggunakan relasi SVD: U = (X @ V) / Sigma
        u = (MatriksSentral @ v) / sigma
        u /= np.linalg.norm(u)  # normalisasi akhir
        ArrayUk.append(u)

    Uk = np.column_stack(ArrayUk).astype(np.float32)

    # 5. Hitung representasi koefisien tiap gambar
    Koefisien = (Uk.T @ MatriksSentral).T.astype(np.float32)

    return MeanVektor, Uk, Koefisien, ArrayEigenvalue
