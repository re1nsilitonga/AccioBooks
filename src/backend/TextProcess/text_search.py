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
# def load_lsa_result(preproc_dir=BASE_DIR/"data/preproc"):
def load_lsa_result(preproc_dir):
    preproc_dir = Path(preproc_dir)

    listKata = np.load(preproc_dir / "listKata.npy")
    idf_vector = np.load(preproc_dir / "matIDF_database.npy")
    U_database = np.load(preproc_dir / "U_database.npy")
    sigma_database = np.load(preproc_dir / "sigma_database.npy")
    D_database = np.load(preproc_dir / "D_database.npy")

    with open(preproc_dir / "txt_metadata.json", "r") as f:
        import json
        metadata = json.load(f)

    ids = [item['id'] for item in metadata]
    titles = [item['title'] for item in metadata]

    print("[DEBUG] Loaded LSA result")
    # print(f"  mean shape = {mean.shape}")
    # print(f"  Uk shape = {Uk.shape}")
    # print(f"  coeffs shape = {coeffs.shape}")
    # print(f"  total images = {len(ids)}")

    return ids, titles, listKata, idf_vector, U_database, sigma_database, D_database

def getQuery(listKata, matIDF_database, U_database, sigma_database) :
    arrayOfDokumen = []
    query = input("masukkan query yang dicari: ")
    arrayOfDokumen.append(query)

    termDokum = LSA.bikinMatriksTermDokumenQuery(arrayOfDokumen, listKata)

    matTF = LSA.buatMatriksTF(termDokum)
    matTF_IDF = matIDF_database @ matTF

    D_query = (matTF_IDF.T @ U_database.T) @ LSA.inversSigma(sigma_database)

    return D_query.flatten() # ubah jadi vektor

def search_query(queryID, preproc_dir: str, k: int = 5) :
    ids, titles, listKata, idf_vector, U_database, sigma_database, D_database = load_lsa_result(preproc_dir)
    print(f"id query = {queryID}")
    # banyakKata = len(listKata)
    # ukuranIDF = len(idf_vector)
    # print("idf_vector shape:", idf_vector.shape)
    # idf_vector = np.hstack((idf_vector, 0))
    # while len(listKata) != len(idf_vector) :
    #     if len(idf_vector > len(listKata)):
    #         idf_vector = np.delete(idf_vector, -1)
    #     else :
    #         idf_vector = np.hstack(idf_vector, 0)
    # matIDF_database = sc.sparse.diags(idf_vector, format='csc', dtype=np.float64)
    # listKata_dipotong = listKata[:ukuranIDF]
    
    # D_query = getQuery(listKata, matIDF_database, U_database, sigma_database)
    for i in range (len(D_database)) :
        if (int(ids[i]) == int(queryID)) :
            D_query = D_database[i]
            print(f"ID ditemukan D_query: {ids[i]}")
            break
    

    listKemiripan = []
    for i in range (len(D_database)) :
        if (ids[i] != queryID) :
            score = LSA.cosineSimilarity(D_database[i], D_query)
            listKemiripan.append({
                # "index": ids[i],
                "id": ids[i],
                "similarity": score,
            })
    
    listKemiripan = sorted(
        listKemiripan,
        key = lambda x : x["similarity"],
        reverse = True
    )

    # for item in listKemiripan:
    #     print(f"Doc {item['id']} → similarity = {item['similarity']:.4f}")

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
# search_query()

# query = input()
# search_title(query, BASE_DIR/"data/preproc", 5)