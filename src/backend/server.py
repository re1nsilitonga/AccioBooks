import subprocess
from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pathlib import Path
import sys
import json

# ======== SETUP FASTAPI ========
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ======== PATH FIX =========
BACKEND_DIR = Path(__file__).resolve().parent
IMAGE_PROCESS_DIR = BACKEND_DIR / "ImageProcess"
MAKEDATA_SCRIPT = IMAGE_PROCESS_DIR / "main.py"
SEARCH_SCRIPT = IMAGE_PROCESS_DIR / "image_search.py"
ROOT_DIR = BACKEND_DIR.parents[2]
DATA_DIR = ROOT_DIR / "data"
app.mount("/static", StaticFiles(directory=DATA_DIR), name="static")

PYTHON = sys.executable  # Python interpreter yang lagi jalan


# ======== 1. Run preprocessor saat server start ========
@app.on_event("startup")
def generate_preproc():
    print("[BACKEND] Generating preprocessed data...")

    subprocess.run([PYTHON, str(MAKEDATA_SCRIPT)], check=True)

    print("[BACKEND] Preprocessing done.")


# ======== 2. Endpoint test ========
@app.get("/")
def ping():
    return {"message": "Backend is running"}


# ======== 3. SEARCH IMAGE ENDPOINT ========
@app.post("/api/search-image")
async def search_image(file: UploadFile = File(...)):
    temp_file = BACKEND_DIR / "uploaded_query.jpg"

    # Save upload
    with open(temp_file, "wb") as f:
        f.write(await file.read())

    # Call image_search.py
    result = subprocess.run(
        [PYTHON, str(SEARCH_SCRIPT), str(temp_file)],
        capture_output=True,
        text=True
    )

    output_text = result.stdout

    lines = [l.strip() for l in output_text.splitlines()]
    matches = []
    parsing = False
    for line in lines:
        if line.startswith("[RESULT]"):
            parsing = True
            continue
        if parsing and line:
            try:
                left, right = line.split("|")
                book_id_str = left.split("=")[-1].strip()
                cosine_str = right.split("=")[-1].strip()
                matches.append({
                    "id": book_id_str,
                    "similarity": float(cosine_str)
                })
            except Exception:
                pass

    books_file = DATA_DIR / "books.json"
    books_meta = {}
    if books_file.exists():
        with open(books_file, "r", encoding="utf-8") as f:
            books_meta = json.load(f)

    resp = []
    for m in matches:
        bid = str(m["id"])
        meta = books_meta.get(bid, {})
        cover = meta.get("cover", "")
        cover_name = Path(cover).name if cover else ""
        resp.append({
            "id": int(bid) if bid.isdigit() else bid,
            "title": meta.get("title", ""),
            "author": meta.get("author", ""),
            "synopsis": meta.get("synopsis", ""),
            "content": meta.get("content", ""),
            "cover_image": f"/static/covers/{cover_name}" if cover_name else "",
            "similarity": m.get("similarity", 0.0)
        })

    return {"matches": resp}
