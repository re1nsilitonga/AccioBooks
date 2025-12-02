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
from src.backend.TextProcess.text_search import search_uploaded_txt_content as search_uploaded_txt_func
from src.backend.TextProcess.text_search import search_topic as search_topic_func
import shutil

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
    # ini buat pca (pakai Go preprocessing!)
    preproc_dir = DATA_DIR / "preproc"
    required = [
        preproc_dir / "image_mean.npy",
        preproc_dir / "Uk.npy",
        preproc_dir / "image_coeffs.npy",
        preproc_dir / "eigenvalues.npy",
        preproc_dir / "image_ids.json",
    ]
    if not all(p.exists() for p in required):
        # Jalankan Go preprocessing jika tersedia
        go_exe = IMAGE_PROCESS_DIR / "preprocessing.exe"
        if go_exe.exists():
            try:
                subprocess.run([str(go_exe)], cwd=IMAGE_PROCESS_DIR, check=True)
            except subprocess.CalledProcessError as e:
                print(f"Error running existing preprocessing.exe: {e}")
                return
        else:
            # Cari compiler `go` di PATH
            go_bin = shutil.which("go")
            # Jika tidak ditemukan, cek lokasi default instalasi di Windows
            if not go_bin:
                default_go = Path("C:/Program Files/Go/bin/go.exe")
                if default_go.exists():
                    go_bin = str(default_go)

            if not go_bin:
                # Tidak ada go dan tidak ada exe -> beritahu dan lanjut (tanpa preprocessing)
                print("Warning: 'go' compiler not found and 'preprocessing.exe' missing. Skipping image preprocessing.")
                print("Please install Go or build the preprocessing binary manually in src/backend/ImageProcess")
                return

            # Build and run using discovered go
            try:
                subprocess.run([go_bin, "build", "-o", "preprocessing.exe"], cwd=IMAGE_PROCESS_DIR, check=True)
                subprocess.run([str(go_exe)], cwd=IMAGE_PROCESS_DIR, check=True)
            except subprocess.CalledProcessError as e:
                print(f"Go build or run failed: {e}")
                return
    
    # Text preprocessing with Go binary
    print("Checking text preprocessing...")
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
        print("Text preprocessing files already exist, skipping")
        return
    
    print("Generating text preprocessing...")
    TEXT_PROC_DIR = BACKEND_DIR / "TextProcess"
    text_exe = TEXT_PROC_DIR / "text_preprocessing.exe"
    
    # Check if Go binary exists, if not try to build it
    if not text_exe.exists():
        print("Building Go text preprocessing binary...")
        go_cmd = shutil.which("go")
        if go_cmd is None:
            go_cmd = "C:/Program Files/Go/bin/go.exe"
        
        try:
            build_result = subprocess.run(
                [go_cmd, "build", "-o", "text_preprocessing.exe"],
                cwd=TEXT_PROC_DIR,
                check=True,
                capture_output=True,
                text=True
            )
            print("Go binary built successfully")
        except (subprocess.CalledProcessError, FileNotFoundError) as e:
            print(f"[WARNING] Failed to build Go binary: {e}")
            print("Falling back to Python implementation...")
            text_exe = None
    
    # Run Go binary if available, otherwise use Python
    try:
        if text_exe and text_exe.exists():
            print("Running Go text preprocessing (fast)...")
            result = subprocess.run(
                [str(text_exe)],
                cwd=ROOT_DIR,
                check=True,
                capture_output=True,
                text=True
            )
            print(result.stdout)
        else:
            print("Running Python text preprocessing (slower)...")
            result = subprocess.run(
                [PYTHON, "-m", TEXT_MAKEDATA_NAME],
                cwd=ROOT_DIR,
                check=True,
                capture_output=True,
                text=True
            )
            print(result.stdout)
    except subprocess.CalledProcessError as e:
        print(f"[WARNING] Text preprocessing failed: {e}")
        print(f"stdout: {e.stdout}")
        print(f"stderr: {e.stderr}")
        print("Continuing without text preprocessing...")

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
def search_by_title(query: str, k: int = 5):
    try:
        top_matches = search_title_func(query=query, preproc_dir=str(DATA_DIR / "preproc"), k=k)
    except Exception as e:
        print(f"Error during title search: {e}")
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
        resp.append({
            "id": int(bid) if bid.isdigit() else bid,
            "title": meta.get("title", ""),
            "author": meta.get("author", ""),
            "synopsis": meta.get("synopsis", ""),
            "cover_image": f"http://localhost:8000/static/{cover}" if cover else "",
            "similarity": m.get("similarity", 0.0)
        })
    
    return {"matches": resp}


@app.get("/api/search-topic")
def search_by_topic(query: str, k: int = 5):
    try:
        top_matches = search_topic_func(query=query, preproc_dir=str(DATA_DIR / "preproc"), k=k)
    except Exception as e:
        print(f"Error during topic search: {e}")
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
        resp.append({
            "id": int(bid) if bid.isdigit() else bid,
            "title": meta.get("title", ""),
            "author": meta.get("author", ""),
            "synopsis": meta.get("synopsis", ""),
            "cover_image": f"http://localhost:8000/static/{cover}" if cover else "",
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

# ======== 6. SEARCH BY UPLOADED TXT ========
@app.post("/api/search-text-file")
async def search_text_file(file: UploadFile = File(...), k: int = 5):
    # Accept only .txt
    filename = file.filename or "uploaded.txt"
    if not filename.lower().endswith('.txt'):
        return {"matches": [], "error": "Only .txt files are supported"}

    # Save uploaded file to temp path for Go binary
    temp_txt = BACKEND_DIR / "uploaded_query.txt"
    try:
        content_bytes = await file.read()
        with open(temp_txt, "wb") as f:
            f.write(content_bytes)
    except Exception as e:
        return {"matches": [], "error": f"Failed to read/write file: {e}"}

    # Prefer Go search (consistent with preprocessing); fallback to Python
    top_matches = []
    text_exe = TEXT_PROCESS_DIR / "text_preprocessing.exe"
    if text_exe.exists():
        try:
            # Call: text_preprocessing.exe search-file <path> <k>
            proc = subprocess.run(
                [str(text_exe), "search-file", str(temp_txt), str(int(k))],
                cwd=ROOT_DIR,
                check=True,
                capture_output=True,
                text=True,
            )
            # Parse JSON from stdout
            output = proc.stdout.strip()
            data = json.loads(output.splitlines()[-1]) if output else {"matches": []}
            raw_matches = data.get("matches", [])
            # Normalize types
            for m in raw_matches:
                try:
                    sim = float(m.get("similarity", 0.0))
                    mid = str(m.get("id", ""))
                    top_matches.append({"id": mid, "similarity": sim})
                except Exception:
                    continue
        except Exception as e:
            print(f"[WARN] Go text search failed: {e}. Trying to rebuild...")
            # Try to rebuild the Go binary once
            go_cmd = shutil.which("go") or "C:/Program Files/Go/bin/go.exe"
            try:
                subprocess.run([go_cmd, "build", "-o", "text_preprocessing.exe"], cwd=TEXT_PROCESS_DIR, check=True)
                proc = subprocess.run(
                    [str(text_exe), "search-file", str(temp_txt), str(int(k))],
                    cwd=ROOT_DIR,
                    check=True,
                    capture_output=True,
                    text=True,
                )
                output = proc.stdout.strip()
                data = json.loads(output.splitlines()[-1]) if output else {"matches": []}
                raw_matches = data.get("matches", [])
                for m in raw_matches:
                    try:
                        sim = float(m.get("similarity", 0.0))
                        mid = str(m.get("id", ""))
                        top_matches.append({"id": mid, "similarity": sim})
                    except Exception:
                        continue
            except Exception as ee:
                print(f"[WARN] Go rebuild/search failed: {ee}. Falling back to Python.")
    if not top_matches:
        try:
            # Fallback Python implementation
            text = content_bytes.decode("utf-8", errors="ignore")
            top_matches = search_uploaded_txt_func(text=text, preproc_dir=str(DATA_DIR / "preproc"), k=k)
        except Exception as e:
            print(f"Error during uploaded text search (py): {e}")
            top_matches = []

    # Map to book metadata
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
        resp.append({
            "id": int(bid) if bid.isdigit() else bid,
            "title": meta.get("title", ""),
            "author": meta.get("author", ""),
            "synopsis": meta.get("synopsis", ""),
            "cover_image": f"http://localhost:8000/static/{cover}" if cover else "",
            "similarity": m.get("similarity", 0.0)
        })

    return {"matches": resp}
