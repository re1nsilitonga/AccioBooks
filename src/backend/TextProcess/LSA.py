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
    # OPTIMIZATION 1: Cache preprocessing + fast tokenizer!
    print(f"   Preprocessing {len(docs)} dokumen (fast mode)...")
    preprocessed_docs = []
    
    # Preprocess semua dokumen sekali aja (pake fast version!)
    for i, doc in enumerate(docs):
        preprocessed_docs.append(dp.preprocess_text_fast(doc))
        if (i + 1) % 100 == 0:
            print(f"   Progress: {i+1}/{len(docs)} dokumen di-preprocess")
    
    print(f"   Preprocessing selesai! Building vocabulary...")
    
    term_index = {} # Dictionary untuk term -> index
    term_list = []  # List untuk menyimpan semua term unik
    
    # OPTIMIZATION 2: Build vocab + count dalam satu pass!
    # Kumpulkan dulu semua term counts per dokumen
    doc_term_counts = []
    
    for i, tokens in enumerate(preprocessed_docs):
        term_count = defaultdict(int)
        for token in tokens:
            if token not in term_index:
                term_index[token] = len(term_list)
                term_list.append(token)
            term_count[token] += 1
        
        doc_term_counts.append(term_count)
        
        if (i + 1) % 100 == 0:
            print(f"   Vocab progress: {i+1}/{len(docs)}, {len(term_list)} unique terms")
    
    print(f"   Vocabulary built: {len(term_list)} unique terms")
    print(f"   Building sparse matrix...")
    
    # OPTIMIZATION 3: Pre-allocate lists untuk speed
    row_indices = []
    col_indices = []
    data = []
    
    M = len(term_list)
    D = len(docs)
    
    # Build sparse matrix dari cached counts
    for doc_idx, term_count in enumerate(doc_term_counts):
        for term, count in term_count.items():
            term_idx = term_index[term]
            row_indices.append(term_idx)
            col_indices.append(doc_idx)
            data.append(count)

    doc_term_matrix_sparse = csc_matrix((data, (row_indices, col_indices)), shape=(M, D), dtype=np.float64)
    print(f"   Matrix created: {M} terms x {D} docs, {len(data)} non-zero entries")
    
    return term_list, doc_term_matrix_sparse

# LSA.py

def bikinMatriksTermDokumenQuery(docs, term_list):
    term_index = {term: idx for idx, term in enumerate(term_list)}
    
    row_indices = []
    col_indices = []
    data = []
    
    M = len(term_list)
    D_query = len(docs)

    for doc_idx, doc in enumerate(docs):
        # OPTIMIZATION: Pake fast tokenizer juga untuk query!
        tokens = dp.preprocess_text_fast(doc)
        term_count = defaultdict(int)

        for token in tokens:
            term_count[token] += 1
        
        for term, count in term_count.items():
            if term in term_index:
                term_idx = term_index[term]
                row_indices.append(term_idx)
                col_indices.append(doc_idx)
                data.append(count)
    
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

def k_eigenTerbesar_randomized(matrix, k):
    """
    OPTIMIZATION 2: Randomized eigenvalue decomposition (mirip pca.go)
    Lebih cepat dari power iteration untuk top-k eigenvalues
    """
    n = matrix.shape[0]
    
    # Oversampling: ambil lebih banyak untuk akurasi
    p = min(10, n - k)
    l = min(k + p, n)
    
    print(f"   Randomized method: n={n}, k={k}, l={l}")
    
    # 1. Random projection: Omega (n x l) matriks random
    np.random.seed(42)
    Omega = np.random.randn(n, l)
    
    # 2. Y = A @ Omega (approximate range)
    Y = matrix @ Omega
    
    # 3. Power iteration untuk akurasi (q iterations)
    q = 2
    for _ in range(q):
        Y = matrix @ (matrix @ Y)
    
    # 4. QR decomposition untuk orthonormalize
    Q, _ = np.linalg.qr(Y)
    
    # 5. B = Q^T @ A @ Q (project ke subspace kecil)
    B = Q.T @ matrix @ Q
    
    # 6. Eigendecomposition dari matrix kecil B (l x l)
    eigenvalues_full, eigenvectors_B = np.linalg.eigh(B)
    
    # 7. Urutkan descending, ambil top-k
    idx = np.argsort(eigenvalues_full)[::-1][:k]
    eigenvalues = eigenvalues_full[idx]
    eigenvectors_B = eigenvectors_B[:, idx]
    
    # 8. Project balik ke space asli: V = Q @ eigenvectors_B
    eigenvectors = Q @ eigenvectors_B
    
    # Format sesuai output lama
    listNilaiEigen = [[val] for val in eigenvalues]
    listVektorEigen = [eigenvectors[:, i] for i in range(k)]
    
    print(f"   Top-{k} eigenvalues: {eigenvalues[:min(k,5)]}")
    
    return listNilaiEigen, listVektorEigen

def k_eigenTerbesar(matrix, k):
    """Wrapper: pilih method berdasarkan ukuran matrix"""
    n = matrix.shape[0]
    
    # Untuk matrix kecil (<200), pake method lama
    if n < 200:
        return k_eigenTerbesar_old(matrix, k)
    
    # Untuk matrix besar, pake randomized (jauh lebih cepat!)
    return k_eigenTerbesar_randomized(matrix, k)

def k_eigenTerbesar_old(matrix, k):
    """Method lama (slow tapi tetap ada untuk fallback)"""
    listNilaiEigen = []
    listVektorEigen = []

    tolerance = 1e-9
    max_iter = 2000

    for i in range(k):
        nilaiEigen, vektorEigen = cariNilaiEigen(matrix, tolerance, max_iter)
        listNilaiEigen.append([nilaiEigen])
        listVektorEigen.append(vektorEigen)

        mat2 = nilaiEigen * np.outer(vektorEigen, vektorEigen)
        matrix = matrix - mat2
        matrix = (matrix + matrix.T)/2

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