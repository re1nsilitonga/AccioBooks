import json
from pathlib import Path
from PIL import Image
import numpy as np

BASE_DIR = Path(__file__).resolve().parents[3]  
def loadGambar(fileJSON=BASE_DIR / "data" / "books.json", fileCovers=BASE_DIR / "data" / "covers"):
    fileJSON = Path(fileJSON)
    fileCovers = Path(fileCovers)

    if not fileJSON.exists():
        raise FileNotFoundError(f"File JSON Tidak Ditemukan: {fileJSON}")

    if not fileCovers.exists():
        raise FileNotFoundError(f"File Covers Tidak Ditemukan: {fileCovers}")

    with fileJSON.open("r", encoding="utf-8") as f:
        mapper = json.load(f)

    ArrayGambar = []
    for book_id, meta in mapper.items():
        namaCover = Path(meta.get("cover", "")).name
        pathCover = fileCovers / namaCover

        if pathCover.exists():
            ArrayGambar.append({"id": book_id, "path": str(pathCover)})
        else:
            print(f"Tidak Menemukan cover untuk id {book_id} di {pathCover}")

    print(f"Berhasil Load {len(ArrayGambar)} Cover Buku dari {fileCovers}")
    return ArrayGambar


def grayScale(pathGambar):
    img = Image.open(pathGambar).convert("RGB")
    ArrayPixel = np.asarray(img).astype(np.float32)

    # konversi ke grayscale menggunakan rumus luminance
    gray = 0.2126 * ArrayPixel[..., 0] + 0.7152 * ArrayPixel[..., 1] + 0.0722 * ArrayPixel[..., 2]

    VektorGambar = gray.flatten()
    return VektorGambar


def matriksKolom(ArrayGambar):
    ArrayID = []
    ArrayVektor = []

    for item in ArrayGambar:
        ArrayID.append(item["id"])
        VektorGambar = grayScale(item["path"])
        ArrayVektor.append(VektorGambar)

    if len(ArrayVektor) == 0:
        raise RuntimeError("Tidak ada gambar yang berhasil dimuat: cek fileJSON dan fileCovers")

    MatGambar = np.column_stack(ArrayVektor).astype(np.float32)

    print(f"Jumlah gambar: {MatGambar.shape[1]}")
    print(f"Dimensi tiap vektor: {MatGambar.shape[0]}")

    return ArrayID, MatGambar


# if __name__ == "__main__":
#     fileJSON = "data/books.json"
#     fileCovers = "data/covers"

#     if len(sys.argv) >= 2:
#         fileJSON = sys.argv[1]
#     if len(sys.argv) >= 3:
#         fileCovers = sys.argv[2]

#     print("=== MULAI PROSES LOAD GAMBAR ===")
#     print(f"File JSON: {fileJSON}")
#     print(f"Folder Cover: {fileCovers}")

#     ArrayGambar = loadGambar(fileJSON, fileCovers)
#     ArrayID, MatGambar = matriksKolom(ArrayGambar)

#     print("=== SELESAI LOAD GAMBAR ===")
