import json
import numpy as np
import math
from pathlib import Path
from scipy.sparse import csc_matrix
import scipy as sc

# import dataPreparation as dp
# import LSA
from . import dataPreparation as dp
from . import LSA

def simpanPreprocessing(idBuku, titles, listKata, matIDF_database, U_database, sigma_database, D_database, folderSimpan="data/preproc") :
    folderSimpan = Path(folderSimpan)
    folderSimpan.mkdir(parents=True, exist_ok=True)

    idf_vector = matIDF_database.data

    # np.save(folderSimpan / "listKata.npy", ids)
    np.save(folderSimpan / "listKata.npy", listKata)
    np.save(folderSimpan / "matIDF_database.npy", idf_vector)
    np.save(folderSimpan / "U_database.npy", U_database)
    np.save(folderSimpan / "sigma_database.npy", sigma_database)
    np.save(folderSimpan / "D_database.npy", D_database)

    metadata = []
    for i in range(len(idBuku)) :
        metadata.append({"id": idBuku[i], "title": titles[i]})

    with open(folderSimpan / "txt_metadata.json", "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    print(f"Berhasil menyimpan semua hasil LSA ke {folderSimpan}")

BASE_DIR = Path(__file__).resolve().parents[3]
def Preprocessing(
    fileJSON = BASE_DIR / "data" / "books.json",
    folderBuku = BASE_DIR / "data" / "txt",
    folderSimpan = BASE_DIR / "data" / "preproc"
):
    # OPTIMIZATION 3: Skip jika file sudah ada (kayak Go preprocessing check)
    folderSimpan = Path(folderSimpan)
    required_files = [
        folderSimpan / "listKata.npy",
        folderSimpan / "matIDF_database.npy",
        folderSimpan / "U_database.npy",
        folderSimpan / "sigma_database.npy",
        folderSimpan / "D_database.npy",
        folderSimpan / "txt_metadata.json"
    ]
    
    if all(f.exists() for f in required_files):
        print("========================================")
        print("  Text preprocessing files exist, skip!")
        print("========================================")
        return
    
    print("========================================")
    print("====== MEMULAI PREPROCESSING TEXT ======")
    print("========================================")

    # 1) Load dataset
    print("\n[STEP 1] Memuat dataset...")
    isiBuku = dp.loadIsiBuku(fileJSON, folderBuku)
    print(f"Berhasil memuat {len(isiBuku)} isi buku")

    # 2) Membaca isi buku dan memasukkannya ke dalam arrayOfDocument
    print("\n[STEP 2] Membaca isi buku...")
    ids, titles, arrayOfDokumen = dp.read_documents(isiBuku)
    # arrayOfDokumen = ["The quick brown fox jumps over the lazy dog.", 
    #                 "The quick programmer jumped on laziness.",
    #                 "A fox and a dog were playing quickly.",
    #                 "Hi there i am tom the farmer"]
    # ids = [1,2,3,4]
    print("Berhasil membaca isi buku")

    # 3) Membuat matrix-term-document
    print("\n[STEP 3] Membuat Matrix-Term-Document...")
    listKata, termDokum = LSA.bikinMatriksTermDokumen(arrayOfDokumen)
    print("Selesai membuat Matrix-Term-Document")

    # 4) Melakukan perhitungan untuk LSA
    print("\n[STEP 4] Melakukan perhitungan untuk LSA...")
    print("   Menghitung TF-IDF...")
    matTF = LSA.buatMatriksTF(termDokum)
    matIDF = LSA.buatMatriksIDF(termDokum)
    matTF_IDF = matIDF @ matTF

    print("   Menghitung A^T @ A (sparse operation)...")
    ATA = matTF_IDF.transpose() @ matTF_IDF
    
    print("   Converting to dense untuk eigendecomposition...")
    ATA_dense = ATA.toarray()
    
    print("   Menghitung top-5 eigenvalues & eigenvectors...")
    arrayEigen, arrayVektorEigen = LSA.k_eigenTerbesar(ATA_dense, 5)

    # n = len(matTF_IDF[0])
    # m = len(matTF_IDF)

    m, n = matTF_IDF.shape
    k = len(arrayEigen)
    sigma = np.zeros((k, k))

    for i in range (k) :
        if (arrayEigen[i][0] != 0) :
            sigma[i][i] = math.sqrt(arrayEigen[i][0])

    # normalized_V = [[0 for j in range(n)] for i in range(k)]
    normalized_V = np.zeros((k, n))

    for i in range(k) :
        tempMat = arrayVektorEigen[i] / np.linalg.norm(arrayVektorEigen[i])
        normalized_V[i] = tempMat
    
    V_transpose = normalized_V.T

    U = np.zeros((k, m))

    print("   Menghitung matriks U...")
    for i in range(k):
        if sigma[i][i] != 0:
            tempMat = (1/sigma[i][i]) * (matTF_IDF @ arrayVektorEigen[i])
            U[i] = tempMat
        print(f"     U[{i+1}/{k}] calculated")

    print("   Menghitung matriks D...")
    D = V_transpose @ sigma

    # 5) Simpan semua hasil
    print("\n[STEP 5] Menyimpan semua output LSA...")
    simpanPreprocessing(ids, titles, listKata, matIDF, U, sigma, D, folderSimpan)


    print("\n==========================================")
    print("          PREPROCESSING SELESAI           ")
    print("==========================================")

if __name__ == "__main__":
    Preprocessing()