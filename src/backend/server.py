import subprocess
from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pathlib import Path
import sys
import json
from src.backend.ImageProcess.image_search import search_image as search_image_func
from src.backend.TextProcess.text_search import search_title as search_title_func
from src.backend.TextProcess.text_search import search_query as search_query_func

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
MAKEDATA_NAME = "src.backend.ImageProcess.main"
SEARCH_SCRIPT = IMAGE_PROCESS_DIR / "image_search.py"
TEXT_PROCESS_DIR = BACKEND_DIR / "TextProcess"
TEXT_MAKEDATA_SCRIPT = TEXT_PROCESS_DIR / "main.py"
TEXT_MAKEDATA_NAME = "src.backend.TextProcess.main"
TEXT_SEARCH_SCRIPT = TEXT_PROCESS_DIR / "text_search.py"
ROOT_DIR = BACKEND_DIR.parents[1]
DATA_DIR = ROOT_DIR / "data"
app.mount("/static", StaticFiles(directory=DATA_DIR), name="static")

PYTHON = sys.executable  # Python interpreter yang lagi jalan


# ======== 1. Run preprocessor saat server start ========
@app.on_event("startup")
def generate_preproc():
    # ini buat pca
    preproc_dir = DATA_DIR / "preproc"
    required = [
        preproc_dir / "image_mean.npy",
        preproc_dir / "Uk.npy",
        preproc_dir / "image_coeffs.npy",
        preproc_dir / "eigenvalues.npy",
        preproc_dir / "image_ids.json",
    ]
    # if all(p.exists() for p in required):
    #     return
    if not all(p.exists() for p in required) :
        # subprocess.run([PYTHON, "-m", str(MAKEDATA_NAME)], check=True)
        subprocess.run([PYTHON, str(MAKEDATA_SCRIPT)], check=True)
    
    # ini buat lsa
    preproc_text_dir = DATA_DIR / "preproc"
    required_text = [
        preproc_text_dir / "listKata.npy",
        preproc_text_dir / "matIDF_database.npy", 
        preproc_text_dir / "U_database.npy",
        preproc_text_dir / "sigma_database.npy",
        preproc_text_dir / "D_database.npy",
        preproc_text_dir / "txt_metadata.json",
    ]
    if all(p.exists() for p in required_text):
        return # Jika semua file teks sudah ada, keluar
        
    subprocess.run([PYTHON, "-m", str(TEXT_MAKEDATA_NAME)], check=True) # TEXT_MAKEDATA_SCRIPT = TextProcess/main.py

# ======== 2. Endpoint test ========
@app.get("/")
def ping():
    return {"message": "Backend is running"}

# ======== Books endpoints ========
@app.get("/api/books")
def list_books(page: int = 1, size: int = 20):
    books_file = DATA_DIR / "books.json"
    if not books_file.exists():
        return {"books": [], "page": page, "size": size, "total": 0}

    with open(books_file, "r", encoding="utf-8") as f:
        books_meta = json.load(f)

    items = []
    for bid, meta in books_meta.items():
        cover = meta.get("cover", "")
        cover_name = Path(cover).name if cover else ""
        items.append({
            "id": int(bid) if str(bid).isdigit() else bid,
            "title": meta.get("title", ""),
            "author": meta.get("author", ""),
            "synopsis": meta.get("synopsis", ""),
            "content": "",
            "cover_image": f"http://localhost:8000/static/{cover}" if cover else "",
        })

    items.sort(key=lambda x: x["id"] if isinstance(x["id"], int) else 0)
    start = (page - 1) * size
    end = start + size
    return {"books": items[start:end], "page": page, "size": size, "total": len(items)}

@app.get("/api/book/{book_id}")
def get_book(book_id: int):
    books_file = DATA_DIR / "books.json"
    if not books_file.exists():
        return {}

    with open(books_file, "r", encoding="utf-8") as f:
        books_meta = json.load(f)

    meta = books_meta.get(str(book_id), {})
    cover = meta.get("cover", "")
    txt_path = meta.get("txt", "")
    content = ""
    if txt_path:
        txt_file = DATA_DIR / txt_path
        if txt_file.exists():
            try:
                content = txt_file.read_text(encoding="utf-8")
            except Exception:
                content = ""

    cover_url = f"http://localhost:8000/static/{cover}" if cover else ""
    return {
        "id": book_id,
        "title": meta.get("title", ""),
        "author": meta.get("author", ""),
        "synopsis": meta.get("synopsis", ""),
        "content": content,
        "cover_image": cover_url,
    }


# ======== 3. SEARCH IMAGE ENDPOINT ========
@app.post("/api/search-image")
async def search_image(file: UploadFile = File(...)):
    temp_file = BACKEND_DIR / "uploaded_query.jpg"

    # Save upload
    with open(temp_file, "wb") as f:
        f.write(await file.read())

    try:
        top = search_image_func(str(temp_file), preproc_dir=str(DATA_DIR / "preproc"), k=5)
        matches = [{"id": str(img_id), "similarity": float(score)} for score, img_id in top]
    except Exception:
        matches = []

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
            "cover_image": f"http://localhost:8000/static/covers/{cover_name}" if cover_name else "",
            "similarity": m.get("similarity", 0.0)
        })

    return {"matches": resp}

# ======== 4. SEARCH TEXT ENDPOINT ========
@app.get("/api/search-text")
def search_text(query: str):
    if not query:
        return {"matches": []}
    
    # Panggil fungsi pencarian dari text_search.py
    try:
        top_matches = search_title_func(
            query=query, 
            preproc_dir=str(DATA_DIR / "preproc"), 
            k=5
        )
        
        matches = top_matches
    except Exception as e:
        print(f"Error during text search: {e}")
        matches = []

    # Ambil metadata buku untuk ditampilkan di frontend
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
            "cover_image": f"http://localhost:8000/static/covers/{cover_name}" if cover_name else "",
            "similarity": m.get("similarity", 0.0)
        })

    return {"matches": resp}

# ======== 5. SEARCH RECOMMENDATION ENDPOINT ========
@app.get("/api/recommend/{book_id}")
def recommend_books(book_id: int):
    
    try :
        top_matches = search_query_func(queryID=book_id, preproc_dir=str(DATA_DIR / "preproc"), k=5)
    except Exception as e:
        print(f"Error during recommendation search: {e}")
        top_matches = []
    
    books_file = DATA_DIR / "books.json"
    books_meta = {}
    if books_file.exists():
        with open(books_file, "r", encoding="utf-8") as f:
            books_meta = json.load(f)

    resp = []
    for m in top_matches:
        bid = str(m["id"])
        meta = books_meta.get(bid, {})
        cover = meta.get("cover", "")
        cover_name = Path(cover).name if cover else ""
        resp.append({
            "id": int(bid) if bid.isdigit() else bid,
            "title": meta.get("title", ""),
            "author": meta.get("author", ""),
            "synopsis": meta.get("synopsis", ""),
            "cover_image": f"http://localhost:8000/static/{cover}" if cover else "", # NOTE: Pastikan path cover image benar
            "similarity": m.get("similarity", 0.0)
        })
    
    return {"recommendations": resp}