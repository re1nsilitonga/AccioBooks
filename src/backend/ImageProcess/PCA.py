import numpy as np
from PIL import Image
from pathlib import Path

# ============================================================
#  POWER ITERATION UNTUK MATRIKS SIMETRIS
# ============================================================
def iterasiDayaSimetris(Matriks, maks_iter=2000, toleransi=1e-9, seed=0):
    n = Matriks.shape[0]
    rng = np.random.RandomState(seed)

    # vektor random awal
    Vektor = rng.randn(n)
    Vektor /= np.linalg.norm(Vektor)

    prev = None

    for _ in range(maks_iter):
        Av = Matriks @ Vektor
        norm = np.linalg.norm(Av)
        if norm == 0:
            return 0.0, np.zeros_like(Vektor)

        VektorBaru = Av / norm
        lam = VektorBaru @ (Matriks @ VektorBaru)

        # cek konvergensi
        if prev is not None and abs(lam - prev) < toleransi:
            return lam, VektorBaru

        prev = lam
        Vektor = VektorBaru

    return lam, Vektor


# ============================================================
#  AMBIL TOP-k EIGENVALUE & EIGENVECTOR (DEFLATION)
# ============================================================
def ambilTopKEigen(Matriks, k):
    Matriks = Matriks.copy()
    ArrayEigenvalue = []
    ArrayEigenvektor = []

    for i in range(k):
        lam, Vektor = iterasiDayaSimetris(Matriks, seed=i+10)
        if lam < 1e-12:  # jika sangat kecil → berhenti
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
    """
    Input:
        MatriksGambar : matriks (d × N), tiap kolom 1 gambar
        k : jumlah komponen utama
    Output:
        MeanVektor : (d)
        Uk : (d × k) basis eigencover
        Koefisien : (N × k) representasi tiap gambar
        ArrayEigenvalue : (k)
    """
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


if __name__ == "__main__":
    print("File ini bukan dijalankan langsung. Gunakan eigen_covers_preprocess.py")
