from . import dataPreparation as dp
# import dataPreparation as dp
import numpy as np
from collections import defaultdict
import math
from pathlib import Path
from scipy.sparse import csc_matrix
import scipy as sc
import random

def buatVectorRandom(size) :
    res = [[0 for j in range(1)] for i in range(size)]

    for i in range(size) :
        res[i][0] = random.random()
    
    return res

def bikinMatriksTermDokumen(docs):

    term_index = {} # Dictionary untuk term -> index
    term_list = []  # List untuk menyimpan semua term unik

    i = 1
    for doc in docs:
        tokens = dp.preprocess_text(doc)

        for token in tokens:
            if token not in term_index:
                term_index[token] = len(term_list)
                term_list.append(token)
        print(f"Berhasil masukin token ke list token untuk buku ke-{i}")
        i += 1
    
    row_indices = [] # Indeks baris (Term)
    col_indices = [] # Indeks kolom (Dokumen)
    data = []        # Nilai (Term Frequency / Count)
    
    M = len(term_list) # Jumlah baris (Terms)
    D = len(docs)      # Jumlah kolom (Documents)

    i = 1
    for doc_idx, doc in enumerate(docs):
        tokens = dp.preprocess_text(doc)
        term_count = defaultdict(int)

        for token in tokens:
            term_count[token] += 1
        
        for term, count in term_count.items():
            if term in term_index:
                term_idx = term_index[term]
                
                row_indices.append(term_idx) # Term ke-i
                col_indices.append(doc_idx)  # Dokumen ke-j
                data.append(count)
        
        print(f"Selesai membuat Matrix Term Document untuk buku ke-{i}")
        i += 1

    doc_term_matrix_sparse = csc_matrix((data, (row_indices, col_indices)), shape=(M, D), dtype=np.float64)
    
    return term_list, doc_term_matrix_sparse

# LSA.py

def bikinMatriksTermDokumenQuery (docs, term_list):

    term_index = {term: idx for idx, term in enumerate(term_list)}
    
    row_indices = [] # Indeks baris (Term)
    col_indices = [] # Indeks kolom (Dokumen/Query)
    data = []        # Nilai (Term Frequency / Count)
    
    M = len(term_list) # Jumlah baris (Terms)
    D_query = len(docs) # Jumlah kolom (Queries, biasanya 1)

    for doc_idx, doc in enumerate(docs):
        tokens = dp.preprocess_text(doc)
        term_count = defaultdict(int)

        for token in tokens:
            term_count[token] += 1
        
        # Iterasi melalui term count di query saat ini
        for term, count in term_count.items():
            # Hanya masukkan term yang ada di database utama
            if term in term_index:
                term_idx = term_index[term]
                
                # Tambahkan koordinat dan nilai
                row_indices.append(term_idx) # Term ke-i (dari database)
                col_indices.append(doc_idx)  # Query ke-j
                data.append(count)
    
    # Membuat Matriks Sparse (M x D_query)
    doc_term_matrix_sparse = csc_matrix(
        (data, (row_indices, col_indices)), 
        shape=(M, D_query), 
        dtype=np.float64
    )
    
    return doc_term_matrix_sparse

def buatMatriksTF (matrix_sparse) :
    # col_sums = np.array(matrix_sparse.sum(axis=0))[0] 
    col_sums = matrix_sparse.sum(axis=0).A1
    
    inv_col_sums_diag = 1 / col_sums
    inv_col_sums_diag[col_sums == 0] = 0 
    
    # Ubah menjadi matriks diagonal sparse D x D
    inv_diag_matrix = sc.sparse.diags(inv_col_sums_diag, format='csc')
    
    # Kalikan matriks A (M x D) dengan matriks diagonal (D x D)
    # Hasil: A_TF (M x D)
    mat_TF = matrix_sparse.dot(inv_diag_matrix)
    
    return mat_TF

def buatMatriksIDF (matrix_sparse) :
    M, D = matrix_sparse.shape

    # Menghitung Document Frequency (DF)
    # sum(axis=1) menghitung jumlah non-nol per baris (Term)
    # Menggunakan .astype(bool) untuk mendapatkan 1 jika > 0, lalu sum.
    df = np.array(matrix_sparse.astype(bool).sum(axis=1))[:, 0]
    
    # Hitung IDF: log10(D / (1 + df))
    idf = np.log10(D / (1 + df))
    
    # idf_diagonal = np.diag(idf.flatten())

    idf_diagonal_sparse = sc.sparse.diags(idf.flatten(), format='csc')

    # Mengembalikan vektor (M x 1)
    return idf_diagonal_sparse # Kembalikan sebagai numpy array 2D M x 1

def cariNilaiEigen (matrix, tolerance, max_iter) :
    size = len(matrix) # ini size = row = col karena matrix persegi

    # randomnya juga diubah
    v_awal = np.random.rand(size)
    v_awal /= np.linalg.norm(v_awal)

    nilaiEigen = None # ini MARK

    # bagian ini belom tentu bener, nanti cek lagi
    for i in range(max_iter) :
        # v_baru = mu.kaliMatrix(matrix, v_awal)
        v_baru = matrix @ v_awal

        currentEigen = v_awal.T @ v_baru
        # currentEigen = mu.kaliMatrix(mu.transposeMatrix(v_awal), v_baru)

        if nilaiEigen != None and abs(nilaiEigen - currentEigen) < tolerance :
            return currentEigen, v_awal # currentEigen itu nilai eigennya, v_awal itu vektor eigennya

        nilaiEigen = currentEigen
        norm = np.linalg.norm(v_baru)
        
        if norm != 0 :
            v_awal = v_baru / norm

    return nilaiEigen, v_awal

def k_eigenTerbesar (matrix, k) :

    listNilaiEigen = []
    listVektorEigen = []

    tolerance = 1e-9
    max_iter = 2000

    for i in range(k) :
        nilaiEigen, vektorEigen = cariNilaiEigen(matrix, tolerance, max_iter)
        listNilaiEigen.append([nilaiEigen])
        listVektorEigen.append(vektorEigen)

        # rumusnya : A2 = A - lambda(1)*v1*v1_T
        # mat2 = matrix - (nilaiEigen * vektorEigen @ vektorEigen.T)
        mat2 = nilaiEigen * np.outer(vektorEigen, vektorEigen)
        matrix = matrix - mat2
        matrix = (matrix + matrix.T)/2
        # mat2 = mu.kaliSkalarMatrix(vektorEigen, nilaiEigen)
        # mat2 = mu.kaliMatrix(mat2, mu.transposeMatrix(vektorEigen))
        # matrix = mu.kurangMatrix(matrix, mat2)

    return listNilaiEigen, listVektorEigen

def inversSigma (sigma) :
    newSigma = np.array(sigma, copy = True)

    for i in range(len(newSigma)):
        if (newSigma[i][i] != 0) :
            newSigma[i][i] = 1/newSigma[i][i]
    
    return newSigma

def cosineSimilarity (v1, v2) :
    dotProduct = np.dot(v1, v2)

    # for i in range (len(v1)) :
    #     dotProduct += v1[i] * v2[i]

    normV1 = np.linalg.norm(v1)
    normV2 = np.linalg.norm(v2)

    if normV1 == 0 or normV2 == 0:
        return 0.0

    return dotProduct / (normV1 * normV2)


# def test() :
#     print("Memuat dataset...")
#     isiBuku = dp.loadIsiBuku(fileJSON=Path(__file__).resolve().parents[3] / "data" / "books.json", fileTxt=Path(__file__).resolve().parents[3] / "data" / "txt")
#     print("Membaca isi buku...")
#     # ids, arrayOfDokumen = dp.read_documents(isiBuku)
#     print("Berhasil membaca isi buku")

#     arrayOfDokumen = ["The quick brown fox jumps over the lazy dog.", 
#                     "The quick programmer jumped on laziness.",
#                     "A fox and a dog were playing quickly.",
#                     "Hi there i am tom the farmer"]


#     print("Membuat matriks term document...")
#     listKata, termDokum = bikinMatriksTermDokumen(arrayOfDokumen)

#     print("Mencari nilai eigen dan menghitung dekomposisi SVD...")

#     matTF = buatMatriksTF(termDokum)
#     matIDF = buatMatriksIDF(termDokum)
#     # mu.printMatrix(matTF)
#     # print()
#     # mu.printMatrix(matIDF)
#     # ini harus ubah idf jadi diagonal dulu
#     matTF_IDF = matIDF @ matTF 

#     ATA = matTF_IDF.transpose() @ matTF_IDF
#     # ATA = ATA.toarray()

#     # ini eigen2 in harus diubah
#     arrayEigen, arrayVektorEigen = k_eigenTerbesar(ATA, 3)

#     n = len(matTF_IDF[0])
#     m = len(matTF_IDF)
#     k = len(arrayEigen)
#     sigma = np.zeros((k, k))

#     for i in range (k) :
#         if (arrayEigen[i][0] != 0) :
#             sigma[i][i] = math.sqrt(arrayEigen[i][0])

#     normalized_V = [[0 for j in range(n)] for i in range(k)]
#     normalized_V = np.zeros((k, n))

#     for i in range(k) :
#         tempMat = arrayVektorEigen[i] / np.linalg.norm(arrayVektorEigen[i])
#         # normalized_V[i] = mu.MatKeVektor(tempMat)
#         normalized_V[i] = tempMat
    
#     V_transpose = normalized_V.T

#     U = np.zeros((k, m))

#     for i in range(k) :
#         if sigma[i][i] != 0 :
#             # tempMat = mu.kaliSkalarMatrix(mu.kaliMatrix(matTF_IDF, arrayVektorEigen[i]), 1 / sigma[i][i])
#             tempMat = (1/sigma[i][i]) * (matTF_IDF @ arrayVektorEigen[i])
#             # U[i] = mu.MatKeVektor(tempMat)
#             U[i] = tempMat

#     # D = mu.kaliMatrix(V_transpose, sigma)
#     D = V_transpose @ sigma

#     query = getQuery(listKata, matIDF, U, sigma)

#     listKemiripan = []
#     for i in range (len(D)) :
#         score = cosineSimilarity(D[i], query[0])
#         listKemiripan.append({
#             # "index": ids[i],
#             "index": i,
#             "similarity": score
#         })
    
#     listKemiripan = sorted(
#         listKemiripan,
#         key = lambda x : x["similarity"],
#         reverse = True
#     )

#     for item in listKemiripan:
#         print(f"Doc {item['index']} → similarity = {item['similarity']:.4f}")


# test()