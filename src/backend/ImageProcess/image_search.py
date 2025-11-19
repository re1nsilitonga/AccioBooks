import numpy as np
from pathlib import Path
from PIL import Image


# ============================================================
#  LOAD PCA RESULTS
# ============================================================
def load_pca_result(preproc_dir="data/preproc"):
    preproc_dir = Path(preproc_dir)

    mean = np.load(preproc_dir / "image_mean.npy")
    Uk = np.load(preproc_dir / "Uk.npy")
    coeffs = np.load(preproc_dir / "image_coeffs.npy")

    with open(preproc_dir / "image_ids.json", "r") as f:
        import json
        ids = json.load(f)

    print("[DEBUG] Loaded PCA result")
    print(f"  mean shape = {mean.shape}")
    print(f"  Uk shape = {Uk.shape}")
    print(f"  coeffs shape = {coeffs.shape}")
    print(f"  total images = {len(ids)}")

    return mean, Uk, coeffs, ids


# ============================================================
#  LOAD QUERY IMAGE (same as vectorizer in file 1)
# ============================================================
def greyScaleQuery(path):
    img = Image.open(path).convert("RGB")
    ArrayPixel = np.asarray(img).astype(np.float32)

    # konversi ke grayscale menggunakan rumus luminance
    gray = 0.2126 * ArrayPixel[..., 0] + 0.7152 * ArrayPixel[..., 1] + 0.0722 * ArrayPixel[..., 2]

    VektorGambar = gray.flatten()
    return VektorGambar


# ============================================================
#  COSINE SIMILARITY
# ============================================================
def cosine_similarity(a, b):
    dot = np.dot(a, b)
    na = np.linalg.norm(a)
    nb = np.linalg.norm(b)
    if na == 0 or nb == 0:
        return 0.0
    return dot / (na * nb)


# ============================================================
#  IMAGE SEARCH
# ============================================================
def search_image(query_path, preproc_dir="data/preproc", k=5):
    mean, Uk, coeffs, ids = load_pca_result(preproc_dir)

    # 1) load query
    q = greyScaleQuery(query_path)

    # 2) center
    q_center = q - mean

    # 3) project
    q_coeff = Uk.T @ q_center

    # 4) hitung similarity dengan semua dataset
    scores = []
    for i in range(coeffs.shape[0]):
        score = cosine_similarity(q_coeff, coeffs[i])
        scores.append((score, ids[i]))

    # 5) urutkan dari yang paling mirip
    scores.sort(reverse=True, key=lambda x: x[0])

    print("\n[RESULT] Top matches:")
    for s, img_id in scores[:k]:
        print(f"  id={img_id}  |  cosine={s:.4f}")

    return scores[:k]


# ============================================================
#  TEST MODE
# ============================================================
if __name__ == "__main__":
    # contoh: python image_search.py data/query.jpg
    import sys

    if len(sys.argv) < 2:
        print("Usage: python image_search.py <query_image_path>")
        exit()

    query_image = sys.argv[1]
    search_image(query_image)
