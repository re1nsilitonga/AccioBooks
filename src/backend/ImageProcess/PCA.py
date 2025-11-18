import numpy as np
from PIL import Image
from pathlib import Path

# ============================================================
#  POWER ITERATION
# ============================================================
def powerIteration(A: np.ndarray, num_iterations: int, toleransi: float=1e-9) -> tuple[float, np.ndarray]:
    n = A.shape[0]
    b_k = np.random.rand(n)
    b_k /= np.linalg.norm(b_k) # Normalisasi awal

    prev_lam = None

    for _ in range(num_iterations):
        # calculate the matrix-by-vector product Ab_k
        b_k1 = A @ b_k

        # calculate the norm
        norm = np.linalg.norm(b_k1)
        
        if norm == 0:
            return 0.0, np.zeros_like(b_k)

        # re normalize the vector
        b_k = b_k1 / norm
        
        # Hitung Nilai Eigen (Lambda) menggunakan Rayleigh Quotient
        NilaiEigen = b_k @ (A @ b_k) 

        # 5. Cek Konvergensi
        if prev_lam is not None and abs(NilaiEigen - prev_lam) < toleransi:
             return NilaiEigen, b_k

        prev_lam = NilaiEigen
        
    return NilaiEigen, b_k # Mengembalikan hasil setelah iterasi maksimum


# ============================================================
#  AMBIL TOP-k EIGENVALUE & EIGENVECTOR
# ============================================================
def ambilTopKEigen(Matriks, k):
    Matriks = Matriks.copy()
    ArrayEigenvalue = []
    ArrayEigenvektor = []

    MAX_ITER = 2000
    TOLERANSI = 1e-9

    for i in range(k):
        lam, Vektor = powerIteration(Matriks, num_iterations=MAX_ITER, toleransi=TOLERANSI)
        if lam < 1e-12:
            break

        Vektor /= np.linalg.norm(Vektor)
        ArrayEigenvalue.append(lam)
        ArrayEigenvektor.append(Vektor)

        # deflation agar eigen berikutnya orthogonal
        Matriks -= lam * np.outer(Vektor, Vektor)
        Matriks = (Matriks + Matriks.T) / 2  # jaga tetap simetris

    return np.array(ArrayEigenvalue), np.array(ArrayEigenvektor)


# ============================================================
#  PROSES PCA UNTUK EIGENCOVER
# ============================================================
def pcaCovers(MatriksGambar, k, folderSimpan="data/debug"):
    folderSimpan = Path(folderSimpan)
    folderSimpan.mkdir(parents=True, exist_ok=True)

    d, N = MatriksGambar.shape

    # 1. Hitung vektor mean
    MeanVektor = np.mean(MatriksGambar, axis=1)
    MatriksSentral = MatriksGambar - MeanVektor[:, None]

    # 2. Small Matrix Trick: M = Xcᵀ Xc  (N × N)
    MatriksKecil = MatriksSentral.T @ MatriksSentral

    # 3. Ambil top-k eigenvalue & eigenvector
    ArrayEigenvalue, ArrayEigenvektor = ambilTopKEigen(MatriksKecil, k)

    # urutkan descending
    urutan = np.argsort(-ArrayEigenvalue)
    ArrayEigenvalue = ArrayEigenvalue[urutan]
    ArrayEigenvektor = ArrayEigenvektor[urutan]

    Sigma = np.sqrt(np.clip(ArrayEigenvalue, 1e-12, None))

    # 4. Bangun Uk (basis eigencover)
    ArrayUk = []
    for i in range(len(Sigma)):
        v = ArrayEigenvektor[i]
        sigma = Sigma[i]

        u = (MatriksSentral @ v) / sigma
        u /= np.linalg.norm(u)  # normalisasi
        ArrayUk.append(u)

    Uk = np.column_stack(ArrayUk).astype(np.float32)

    # 5. Hitung representasi koefisien tiap gambar
    Koefisien = (Uk.T @ MatriksSentral).T.astype(np.float32)

    return MeanVektor, Uk, Koefisien, ArrayEigenvalue

