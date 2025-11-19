import json
import numpy as np
from pathlib import Path
from PIL import Image

from loadCovers import loadGambar, matriksKolom
from PCA import pcaCovers


# ============================================================
#  SIMPAN OUTPUT PCA
# ============================================================
def simpanPreprocessing(ArrayID, MeanVektor, Uk, Koefisien, ArrayEigenvalue, folderSimpan="data/preproc"):
    folderSimpan = Path(folderSimpan)
    folderSimpan.mkdir(parents=True, exist_ok=True)

    np.save(folderSimpan / "image_mean.npy", MeanVektor)
    np.save(folderSimpan / "Uk.npy", Uk)
    np.save(folderSimpan / "image_coeffs.npy", Koefisien)
    np.save(folderSimpan / "eigenvalues.npy", ArrayEigenvalue)

    with open(folderSimpan / "image_ids.json", "w", encoding="utf-8") as f:
        json.dump(ArrayID, f, indent=2)

    print(f"Berhasil menyimpan semua hasil PCA ke {folderSimpan}")


# # ============================================================
# #  REKONSTRUKSI SAMPEL GAMBAR (UNTUK CEK)
# # ============================================================
# def rekonstruksiSampel(MeanVektor, Uk, Koefisien, folderDebug="data/debug", index=0):
#     folderDebug = Path(folderDebug)
#     folderDebug.mkdir(parents=True, exist_ok=True)

#     # rekonstruksi: x ≈ mean + Uk @ koef
#     x_rekonstruksi = MeanVektor + Uk @ Koefisien[index]

#     img = x_rekonstruksi - x_rekonstruksi.min()
#     if img.max() > 0:
#         img = img / img.max() * 255

#     Image.fromarray(img.reshape(300, 200).astype(np.uint8)).save(folderDebug / "recon_sample.jpg")
#     print(f"Berhasil menyimpan rekonstruksi sampel ke {folderDebug/'recon_sample.jpg'}")


# ============================================================
#  PIPELINE PREPROCESSING PCA GAMBAR
# ===========================================================

BASE_DIR = Path(__file__).resolve().parents[3]
def Preprocessing(
    fileJSON = BASE_DIR / "data" / "books.json",
    folderCovers = BASE_DIR / "data" / "covers",
    folderSimpan = BASE_DIR / "data" / "preproc",
    jumlahKomponen=50
):
    print("========================================")
    print("===== MEMULAI PREPROCESSING GAMBAR =====")
    print("========================================")

    # 1) Load dataset
    print("\n[STEP 1] Memuat dataset...")
    ArrayGambar = loadGambar(fileJSON, folderCovers)
    print(f"Jumlah cover berhasil dimuat: {len(ArrayGambar)}")

    # 2) Buat matriks kolom
    print("\n[STEP 2] Membuat matriks kolom gambar...")
    ArrayID, MatriksGambar = matriksKolom(ArrayGambar)
    print(f"MatriksGambar shape: {MatriksGambar.shape}")

    # 3) PCA 
    print("\n[STEP 3] Menghitung PCA...")
    MeanVektor, Uk, Koefisien, ArrayEigenvalue = pcaCovers(MatriksGambar, jumlahKomponen)
    print(f"Uk shape: {Uk.shape}")
    print(f"Koefisien shape: {Koefisien.shape}")
    print(f"Eigenvalues[:10]: {ArrayEigenvalue[:10]}")

    # # 4) Rekonstruksi sampel untuk cek
    # print("\n[STEP 4] Rekonstruksi sampel untuk cek...")
    # rekonstruksiSampel(MeanVektor, Uk, Koefisien)

    # 5) Simpan semua hasil
    print("\n[STEP 5] Menyimpan semua output PCA...")
    simpanPreprocessing(ArrayID, MeanVektor, Uk, Koefisien, ArrayEigenvalue, folderSimpan)

    print("\n==========================================")
    print("          PREPROCESSING SELESAI           ")
    print("==========================================")


# Run jika file ini dipanggil langsung
if __name__ == "__main__":
    Preprocessing()
