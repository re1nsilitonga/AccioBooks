import json
from pathlib import Path
import nltk
from nltk.tokenize import word_tokenize
from nltk.corpus import stopwords
from nltk.stem import SnowballStemmer
import re

stemmer = SnowballStemmer("english")
nltk.download('punkt')
nltk.download('punkt_tab')
nltk.download('stopwords')
BASE_DIR = Path(__file__).resolve().parents[3]  
stop_words = set(stopwords.words('english'))

def loadIsiBuku(fileJSON=BASE_DIR / "data" / "books.json", fileTxt=BASE_DIR / "data" / "txt"):
    fileJSON = Path(fileJSON)
    fileTxt = Path(fileTxt)

    if not fileJSON.exists():
        raise FileNotFoundError(f"File JSON Tidak Ditemukan: {fileJSON}")

    if not fileTxt.exists():
        raise FileNotFoundError(f"File txt (isi buku) Tidak Ditemukan: {fileTxt}")

    with fileJSON.open("r", encoding="utf-8") as f:
        mapper = json.load(f)

    ArrayText = []
    for book_id, meta in mapper.items():
        nameTxt = Path(meta.get("txt", "")).name
        pathTxt = fileTxt / nameTxt

        if pathTxt.exists():
            ArrayText.append({"id": book_id, "path": str(pathTxt), "title": meta.get("title", f"Untitled Book {book_id}")})
        else:
            print(f"Tidak Menemukan file isi buku untuk id {book_id} di {pathTxt}")

    print(f"Berhasil Load {len(ArrayText)} Teks Buku dari {fileTxt}")
    return ArrayText

def read_documents(ArrayText):
    docs = []
    ids = []
    titles = []

    for item in ArrayText:
        with open(item["path"], "r", encoding="utf-8") as f:
            docs.append(f.read())
            ids.append(item["id"])
            titles.append(item["title"])

    return ids, titles, docs

def normalize(tokens):
    clean = []
    for w in tokens:
        w = w.lower()
        w = re.sub(r'[^a-zA-Z]+', '', w)
        if w:
            clean.append(w)
    return clean

def remove_stopwords(tokens):
    return [w for w in tokens if w not in stop_words]

def stem_tokens(tokens):
    return [stemmer.stem(w) for w in tokens]

# OPTIMIZED: Faster tokenizer (regex split lebih cepet dari NLTK word_tokenize)
_word_pattern = re.compile(r'\b[a-zA-Z]+\b')

def preprocess_text_fast(text):
    """Faster version: regex tokenize + inline operations"""
    # Split words pake regex (lebih cepet dari word_tokenize!)
    tokens = _word_pattern.findall(text.lower())
    
    # Filter stopwords + stem in one pass
    result = []
    for w in tokens:
        if len(w) > 1 and w not in stop_words:  # skip single char + stopwords
            result.append(stemmer.stem(w))
    
    return result

def preprocess_text(text):
    """Original method (fallback)"""
    tokens = word_tokenize(text)
    tokens = normalize(tokens)
    tokens = remove_stopwords(tokens)
    tokens = stem_tokens(tokens)
    return tokens


