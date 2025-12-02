# import matrixUtils as mu
import numpy as np
from collections import defaultdict
import math
from pathlib import Path
from scipy.sparse import csc_matrix
import scipy as sc
import random

from . import LSA
from . import dataPreparation as dp
# import LSA
# import dataPreparation as dp

BASE_DIR = Path(__file__).resolve().parents[3]

def load_lsa_result(preproc_dir):
    preproc_dir = Path(preproc_dir)

    # Load listKata (text file from Go, one term per line)
    with open(preproc_dir / "listKata.npy", "r", encoding="utf-8") as f:
        listKata = [line.strip() for line in f if line.strip()]

    # Load IDF (binary float64 array from Go -> vector)
    with open(preproc_dir / "matIDF_database.npy", "rb") as f:
        idf_data = f.read()
        idf_vector = np.frombuffer(idf_data, dtype=np.float64)

    # Load U_database (matrix with header "rows cols\n" then binary float64)
    with open(preproc_dir / "U_database.npy", "rb") as f:
        header = f.readline().decode('utf-8').strip().split()
        rows, cols = int(header[0]), int(header[1])
        data = f.read()
        U_database = np.frombuffer(data, dtype=np.float64).reshape(rows, cols)

    # Load sigma (binary float64 array from Go)
    with open(preproc_dir / "sigma_database.npy", "rb") as f:
        sigma_data = f.read()
        sigma_database = np.frombuffer(sigma_data, dtype=np.float64)

    # Load D_database (matrix with header)
    with open(preproc_dir / "D_database.npy", "rb") as f:
        header = f.readline().decode('utf-8').strip().split()
        rows, cols = int(header[0]), int(header[1])
        data = f.read()
        D_database = np.frombuffer(data, dtype=np.float64).reshape(rows, cols)

    # Load metadata
    with open(preproc_dir / "txt_metadata.json", "r", encoding="utf-8") as f:
        import json
        metadata = json.load(f)

    ids = [item['id'] for item in metadata]
    titles = [item['title'] for item in metadata]

    print(f"[DEBUG] Loaded LSA result: {len(ids)} docs, {len(listKata)} terms, U={U_database.shape}, D={D_database.shape}")

    return ids, titles, listKata, idf_vector, U_database, sigma_database, D_database

def getQuery(listKata, matIDF_database, U_database, sigma_database) :
    arrayOfDokumen = []
    query = input("masukkan query yang dicari: ")
    arrayOfDokumen.append(query)

    termDokum = LSA.bikinMatriksTermDokumenQuery(arrayOfDokumen, listKata)

    matTF = LSA.buatMatriksTF(termDokum)
    # Ensure IDF is diagonal sparse
    if isinstance(matIDF_database, np.ndarray):
        matIDF_database = sc.sparse.diags(matIDF_database.flatten(), format='csc')
    matTF_IDF = matIDF_database @ matTF

    D_query = (matTF_IDF.T @ U_database.T) @ LSA.inversSigma(sigma_database)

    return D_query.flatten() # ubah jadi vektor

def search_query(queryID, preproc_dir: str, k: int = 5) :
    ids, titles, listKata, idf_vector, U_database, sigma_database, D_database = load_lsa_result(preproc_dir)
    
    # FIX: Convert queryID to string untuk comparison
    queryID_str = str(queryID)
    print(f"[DEBUG] Searching similar books for ID: {queryID_str}")
    
    # Find query document vector
    D_query = None
    query_idx = -1
    for i in range(len(D_database)):
        if str(ids[i]) == queryID_str:
            D_query = D_database[i]
            query_idx = i
            print(f"[DEBUG] Query book found at index {i}")
            break
    
    if D_query is None:
        print(f"[WARNING] Query ID {queryID_str} not found in database")
        return []

    # Compute cosine similarity with all OTHER documents
    listKemiripan = []
    for i in range(len(D_database)):
        if i != query_idx:  # FIX: Compare by index, bukan ID string
            score = LSA.cosineSimilarity(D_database[i], D_query)
            listKemiripan.append({
                "id": ids[i],
                "similarity": float(score),  # Ensure float
            })
    
    # Sort by similarity descending
    listKemiripan = sorted(
        listKemiripan,
        key = lambda x : x["similarity"],
        reverse = True
    )

    print(f"[DEBUG] Found {len(listKemiripan)} similar books, returning top {k}")
    return listKemiripan[:k]

def search_title (query : str, preproc_dir: str, k : int = 5):
    ids, titles, listKata, idf_vector, U_database, sigma_database, D_database = load_lsa_result(preproc_dir)

    # listKemiripan = {}
    listKemiripan = []
    n = len(titles)

    for i in range(n) :
        temp = titles[i].lower().find(query.lower())
        if temp != -1:
            # listKemiripan.append(temp, ids[i])
            # listKemiripan.append({"similarity": temp, "id": ids[i]})
            # print(f"judul bukunya adalah {titles[i]}")
            simil = len(query) / len(titles[i])
            listKemiripan.append({"id": ids[i], "similarity": simil})

    # listKemiripan.sort(reverse=True, key=lambda x: x[0])

    listKemiripan = sorted(
        listKemiripan,
        key = lambda x : x["similarity"],
        reverse = True
    )

    # for item in listKemiripan:
    #     print(f"Doc {item['id']} → similarity = {item['similarity']:.4f}")

    return listKemiripan

def search_uploaded_txt_content(text: str, preproc_dir: str, k: int = 5):
    """Search most similar books to an uploaded .txt content using LSA projections.

    Pipeline matches Go `lsa.go` preprocessing:
    - Build query term-document sparse matrix aligned to `listKata`
    - Compute TF for query
    - Multiply by IDF diagonal from `matIDF_database.npy`
    - Project to document space: D_query = (TFIDF^T @ U^T) @ inv(sigma)
    - Cosine similarity against rows of `D_database`
    """
    ids, titles, listKata, idf_vector, U_database, sigma_database, D_database = load_lsa_result(preproc_dir)

    # Build query matrix (M x 1)
    termDokum_query = LSA.bikinMatriksTermDokumenQuery([text], listKata)
    # TF (M x 1)
    matTF_query = LSA.buatMatriksTF(termDokum_query)
    # IDF diagonal (M x M)
    idf_diag = sc.sparse.diags(idf_vector.flatten(), format='csc')
    # TF-IDF (M x 1)
    matTFIDF_query = idf_diag @ matTF_query

    # Project to LSA doc space: (TFIDF^T @ U) has shape (1 x k)
    U = np.asarray(U_database)  # (M x k)
    q_vec = (matTFIDF_query.T @ U)  # -> (1 x k) dense ndarray
    q_vec = np.asarray(q_vec).ravel()  # (k,)

    # Divide by sigma (avoid building diagonal + inversSigma on 1D)
    sigma = np.asarray(sigma_database).reshape(-1)
    sigma_safe = np.where(sigma != 0, sigma, 1e-12)
    D_query = q_vec / sigma_safe  # (k,)

    # Rank by cosine similarity
    results = []
    for i in range(len(D_database)):
        score = LSA.cosineSimilarity(D_database[i], D_query)
        results.append({"id": ids[i], "similarity": float(score)})

    results.sort(key=lambda x: x["similarity"], reverse=True)
    return results[:k]

def search_topic(query: str, preproc_dir: str, k: int = 5):
    """Search by free-text topic/query using LSA projection of the query.
    Returns top-k documents by cosine similarity between query vector and document vectors.
    
    NOTE: The vocabulary contains only mid-frequency terms (appearing in 5-261 documents).
    Very common words (love, time, man, etc.) are filtered out. 
    Queries with no vocabulary matches will return empty results.
    """
    ids, titles, listKata, idf_vector, U_database, sigma_database, D_database = load_lsa_result(preproc_dir)

    # Build term-document matrix for the query (M x 1 sparse)
    termDokum = LSA.bikinMatriksTermDokumenQuery([query], listKata)
    matTF = LSA.buatMatriksTF(termDokum)

    # Ensure idf is a diagonal sparse matrix
    try:
        import scipy.sparse as sps
        if isinstance(idf_vector, (list, tuple)):
            idf_arr = np.array(idf_vector, dtype=np.float64)
            idf_diag = sps.diags(idf_arr, format="csc")
        elif isinstance(idf_vector, np.ndarray):
            idf_diag = sps.diags(idf_vector, format="csc")
        else:
            # fallback: try to coerce
            idf_arr = np.array(idf_vector, dtype=np.float64)
            idf_diag = sps.diags(idf_arr, format="csc")
    except Exception:
        # If scipy.sparse unavailable, fall back to dense multiplication
        idf_diag = None

    if idf_diag is not None:
        matTF_IDF = idf_diag @ matTF
    else:
        # elementwise multiply rows
        matTF_IDF = matTF.multiply(np.array(idf_vector)[:, None])

    # Determine available latent dimension and use requested k (topics)
    if hasattr(D_database, "shape"):
        full_k = D_database.shape[1]
    else:
        full_k = len(D_database[0]) if len(D_database) > 0 else 0

    use_k = max(1, min(k, full_k))

    # Prepare U, sigma, D truncated to first use_k topics
    U_sub = U_database[:, :use_k]

    # Normalize/reshape sigma_database to 2D if necessary
    sigma_arr = sigma_database
    try:
        sigma_mat = np.array(sigma_arr)
        if sigma_mat.ndim == 1:
            sigma_mat = np.diag(sigma_mat)
    except Exception:
        sigma_mat = np.eye(use_k)

    sigma_sub = sigma_mat[:use_k, :use_k]

    D_sub = D_database[:, :use_k]

    # Project query into LSA space using truncated U and sigma
    # matTF_IDF shape: (M, 1) where M = vocab size
    # U_sub shape: (M, use_k)
    # We need: U_sub.T @ matTF_IDF → (use_k, M) @ (M, 1) = (use_k, 1)
    # Then multiply by inverse(sigma_sub) → (use_k, use_k) @ (use_k, 1) = (use_k, 1)
    try:
        # Try sparse matrix multiplication
        temp = U_sub.T @ matTF_IDF  # (use_k, 1)
        D_query = LSA.inversSigma(sigma_sub) @ temp  # (use_k, use_k) @ (use_k, 1)
    except Exception:
        # Fallback to dense
        temp = U_sub.T @ matTF_IDF.toarray()
        D_query = LSA.inversSigma(sigma_sub) @ temp

    Dq = D_query.flatten()

    # Check if query vector is all zeros (no vocabulary matches)
    if np.allclose(Dq, 0):
        print(f"[WARNING] Query '{query}' produced zero vector - no vocabulary matches")
        print(f"[INFO] Vocabulary contains mid-frequency terms only. Try:")
        print(f"  - More specific/rare words (character names, places, unusual terms)")
        print(f"  - Or use title search for common words")
        # Fallback: return empty or try title search
        # For now, return empty to signal no matches
        return []

    listKemiripan = []
    for i in range(len(D_sub)):
        score = LSA.cosineSimilarity(D_sub[i], Dq)
        listKemiripan.append({"id": ids[i], "similarity": float(score)})

    listKemiripan = sorted(listKemiripan, key=lambda x: x["similarity"], reverse=True)
    return listKemiripan[:k]
# search_query()

# query = input()
# search_title(query, BASE_DIR/"data/preproc", 5)