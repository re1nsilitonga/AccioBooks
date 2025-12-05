# Laporan Teknis: Accio Books - Digital Library System

## Desain dan Implementasi

### 1. Arsitektur Aplikasi

Aplikasi **Accio Books** dibangun menggunakan arsitektur **client-server** dengan pemisahan yang jelas antara lapisan frontend dan backend untuk memastikan modularitas, skalabilitas, dan kemudahan maintenance. Arsitektur ini memungkinkan pengembangan independen pada kedua sisi, sehingga perubahan pada antarmuka pengguna tidak mempengaruhi logika server, dan sebaliknya.

Pada sisi **frontend**, aplikasi menggunakan React 19 sebagai library UI untuk membangun komponen interaktif yang responsif dan dinamis. TypeScript diintegrasikan untuk memberikan type safety yang meningkatkan keandalan kode dan mengurangi bug runtime. Styling dilakukan dengan Tailwind CSS v4 yang menyediakan utility-first approach untuk desain yang konsisten dan cepat, sementara Framer Motion v12 memberikan animasi yang smooth untuk meningkatkan user experience. Komunikasi dengan backend dilakukan melalui REST API menggunakan fetch API standar, dengan semua request di-proxy melalui Vite development server untuk menghindari CORS issues selama development.

Sisi **backend** diimplementasikan menggunakan bahasa pemrograman Go yang dipilih karena performa tinggi, concurrency yang native, dan kemampuan compiled language yang menghasilkan binary executable tunggal tanpa runtime dependencies. Server HTTP Go menangani semua request dari frontend, mengintegrasikan preprocessing dan komputasi matematis dalam satu codebase yang efisien. Backend bertanggung jawab atas routing API endpoints, file serving untuk cover images, dan menjalankan algoritma pencarian berbasis LSA dan PCA. Dengan arsitektur ini, server dapat menangani ribuan concurrent requests berkat goroutines Go yang lightweight.

**Data Layer** menggunakan pendekatan hybrid dengan file system storage untuk efisiensi dan kemudahan deployment. Metadata buku disimpan dalam format JSON (`books.json`) yang mudah di-parse dan di-maintain, konten lengkap buku disimpan sebagai file teks individual (`.txt`) untuk memudahkan preprocessing dan retrieval, sementara cover images disimpan sebagai JPEG files. Hasil preprocessing algoritma LSA dan PCA disimpan dalam format binary custom (`.npy`) yang menyimpan matriks dan vektor secara efisien untuk loading yang cepat saat runtime. Pendekatan ini mengeliminasi kebutuhan database relasional yang kompleks sambil tetap memberikan performa yang excellent untuk dataset berukuran medium (ratusan hingga ribuan buku).

Alur komunikasi dalam aplikasi dimulai dari user yang berinteraksi dengan React UI, yang kemudian mengirimkan HTTP request ke Go server melalui proxy Vite. Server memproses request dengan mengakses preprocessing artifacts yang telah dihitung sebelumnya, menjalankan algoritma pencarian yang sesuai (image search dengan PCA atau text search dengan LSA), dan mengembalikan hasil dalam format JSON yang kemudian di-render oleh React components. Arsitektur ini memastikan separation of concerns yang baik: frontend fokus pada presentation dan user interaction, backend fokus pada business logic dan data processing, sementara data layer menyediakan storage yang efisien dan terstruktur.

---

### 2. Teknologi yang Digunakan

Pemilihan teknologi dalam aplikasi Accio Books didasarkan pada pertimbangan performa, developer experience, dan kesesuaian dengan requirements sistem information retrieval yang kompleks.

Pada **frontend**, React 19.2.0 dipilih sebagai foundation karena merupakan library UI yang mature dengan ekosistem yang kaya dan performa rendering yang optimal. TypeScript diintegrasikan untuk memberikan static typing yang mengurangi bugs dan meningkatkan maintainability kode, terutama penting dalam aplikasi yang complex dengan banyak API interactions. Vite 7.2 digunakan sebagai build tool modern yang menawarkan Hot Module Replacement (HMR) yang sangat cepat, sehingga development cycle menjadi lebih efisien dengan instant feedback saat code changes. Tailwind CSS 4.1 dipilih untuk styling karena utility-first approach-nya memungkinkan rapid UI development tanpa perlu menulis custom CSS yang verbose. Framer Motion 12 ditambahkan untuk memberikan animasi yang smooth dan declarative, meningkatkan user experience dengan transisi yang natural. React Router DOM 7.9 menangani client-side routing untuk navigasi multi-halaman tanpa full page reload, sementara Lucide React menyediakan icon library yang konsisten dan modern untuk UI elements.

Pada sisi **backend**, Go 1.21+ dipilih sebagai bahasa utama karena beberapa keunggulan teknis yang krusial untuk aplikasi information retrieval. Go adalah compiled language yang menghasilkan machine code native dengan performa mendekati C/C++, sangat penting untuk operasi matrix computation yang intensif. Built-in concurrency dengan goroutines memungkinkan server menangani ribuan concurrent requests dengan overhead yang minimal, berbeda dengan thread-based concurrency di bahasa lain yang lebih resource-intensive. Untuk HTTP routing, aplikasi menggunakan net/http standard library atau framework seperti Gin/Echo yang menyediakan routing yang efisien dan middleware support. Gonum library digunakan untuk komputasi numerik, menyediakan implementasi optimized untuk operasi matrix seperti SVD, matrix multiplication, dan QR decomposition yang menjadi core dari algoritma LSA dan PCA. Snowball Stemmer library mengimplementasikan algoritma Porter stemming untuk normalisasi kata dalam bahasa Inggris, esensial untuk preprocessing teks agar kata dengan root yang sama (misalnya "running", "runs", "ran") diperlakukan sebagai term yang sama. Encoding/json package digunakan untuk serialization dan deserialization JSON yang efficient untuk API responses.

**Algoritma utama** yang diimplementasikan mencakup empat komponen krusial. **Latent Semantic Analysis (LSA)** dengan Randomized SVD digunakan untuk pencarian teks, mengekstrak struktur semantik latent dari corpus dengan melakukan dekomposisi matriks TF-IDF menjadi ruang dimensi rendah yang menangkap hubungan topik antar dokumen. **Principal Component Analysis (PCA)** diimplementasikan untuk pencarian gambar dengan teknik eigenface, di mana setiap cover buku diproyeksikan ke ruang principal components yang menangkap variasi visual utama. **TF-IDF (Term Frequency-Inverse Document Frequency)** digunakan sebagai representasi dokumen yang memberikan bobot lebih tinggi pada kata yang distinctive untuk dokumen tertentu sambil menurunkan bobot kata umum yang muncul di banyak dokumen. **Cosine Similarity** menjadi metrik kesamaan universal untuk ranking hasil pencarian, mengukur sudut antara vektor representasi query dan dokumen dalam ruang yang telah ditransformasi, dengan nilai 1 menunjukkan kesamaan perfect dan 0 menunjukkan orthogonality (tidak ada kesamaan).

Kombinasi teknologi ini menciptakan tech stack yang balanced antara developer productivity (React, TypeScript, Vite) dan computational performance (Go, Gonum), memungkinkan implementasi sistem information retrieval yang sophisticated namun tetap maintainable dan scalable.

---

### 3. Struktur Program

Struktur program Accio Books dirancang mengikuti prinsip separation of concerns dan modularity, dengan pembagian yang jelas antara data, source code backend dan frontend, dokumentasi, dan testing. Organisasi ini memfasilitasi collaborative development dan memudahkan navigation dalam codebase.

Direktori **data/** menjadi repository sentral untuk semua dataset dan preprocessing artifacts. Subdirektori `books.json` menyimpan metadata lengkap untuk setiap buku termasuk ID unik, judul, penulis, dan sinopsis yang digunakan sebagai sumber data utama untuk list dan detail buku. Folder `covers/` berisi cover images dalam format JPEG dengan naming convention sesuai book ID, memungkinkan efficient lookup saat rendering. Directory `txt/` menyimpan konten lengkap buku dalam format plain text yang mudah di-parse untuk preprocessing dan content retrieval. Yang paling penting adalah folder `preproc/` yang menyimpan hasil preprocessing dalam binary format untuk loading yang sangat cepat saat runtime. File-file seperti `listKata.npy`, `matIDF_database.npy`, `U_database.npy`, `sigma_database.npy`, dan `D_database.npy` merepresentasikan vocabulary, IDF vector, term matrix, singular values, dan document embeddings hasil LSA. Untuk image search, `image_mean.npy`, `Uk.npy`, `image_coeffs.npy`, dan `eigenvalues.npy` menyimpan mean image, top-k eigenvectors, projected coefficients, dan eigenvalues hasil PCA. Metadata files dalam JSON format (`txt_metadata.json`, `image_ids.json`) menyediakan mapping antara indices dalam matrix dan book IDs untuk reconstruction hasil pencarian.

Direktori **src/backend/** mengorganisir semua kode server-side. File `server.go` merupakan entry point utama yang mendefinisikan HTTP router, registers all API endpoints, dan menghandle request-response cycle. Endpoints yang diimplementasikan mencakup `GET /api/books` untuk pagination list, `GET /api/book/{id}` untuk detail, `GET /api/search-text` untuk title search, `POST /api/search-image` untuk image-based search, `POST /api/search-text-file` untuk document upload search, dan `GET /api/recommend/{id}` untuk recommendations. Server juga serve static files dari `data/covers/` melalui endpoint `/static/covers/`. Subdirektori `ImageProcess/` dedicated untuk image preprocessing dan search functionality, dengan `pca.go` mengimplementasikan Randomized PCA algorithm, `image_search.go` menghandle query image preprocessing dan similarity computation, dan `preprocessing.exe` sebagai compiled binary untuk batch preprocessing semua cover images. Subdirektori `TextProcess/` menghandle text-related operations, dengan `lsa.go` implementing Randomized SVD untuk LSA, `main.go` sebagai entry point untuk preprocessing pipeline yang menangani tokenization, stemming, TF-IDF construction, dan LSA computation, `search_query.go` implementing query search logic, dan `text_preprocessing.exe` sebagai compiled binary untuk corpus preprocessing dan query search.

Direktori **src/frontend/** mengorganisir React application dengan struktur yang idiomatik. Folder `src/pages/` berisi page-level components: `Home.tsx` mengimplementasikan halaman utama dengan book list, pagination, dan search interface yang support multiple search modes (title, topic, image, document), sementara `Detail.tsx` menampilkan informasi lengkap buku including cover, synopsis, full content, dan recommendations. Folder `src/components/` menyimpan reusable components: `Navbar.tsx` menyediakan navigation bar dengan integrated search box yang support mode switching dan file upload, `BookCard.tsx` merender individual book card dengan cover, metadata, dan optional similarity score, dan `Layout.tsx` sebagai wrapper component yang menyediakan consistent layout dengan Navbar dan dark mode support. Folder `src/data/` berisi `api.ts` yang centralize semua API calls ke backend, mengexpose functions seperti `fetchBooksPage()`, `searchByImage()`, `searchByDocument()`, `fetchBook()`, `fetchRecommendations()`, dan `searchBooks()`. Folder `src/types/` mendefinisikan TypeScript interfaces untuk type safety, sementara `src/hooks/` berisi custom React hooks seperti `useDarkMode.ts` untuk state management. File `vite.config.ts` mengkonfigurasi development server termasuk proxy settings yang forward `/api/*` dan `/static/*` requests ke backend Go server, mengeliminasi CORS issues selama development.

Organisasi struktur ini memfasilitasi clear separation antara data storage, backend business logic, dan frontend presentation layer, dengan setiap komponen memiliki responsibility yang well-defined dan testable secara independen.

---

### 4. Cara Kerja dan Alur Program

#### **A. Startup & Preprocessing (Saat Server Pertama Kali Dijalankan)**

##### **1. Backend Server Start**

```bash
cd src/backend
go run server.go
```

**Proses Server:**

1. **Initialize Server**: Load Go HTTP router (net/http atau framework)
2. **Check Preprocessing Artifacts**: Cek keberadaan file di `data/preproc/`
   - Jika tidak ada: jalankan preprocessing otomatis
   - Jika sudah ada: skip preprocessing
3. **Register Routes**:
   - `GET /api/books`: List buku dengan pagination
   - `GET /api/book/{id}`: Detail buku
   - `GET /api/search-text`: Search by title
   - `POST /api/search-image`: Search by cover image
   - `POST /api/search-text-file`: Search by document text
   - `GET /api/recommend/{id}`: Book recommendations
   - `GET /static/covers/{id}.jpg`: Serve cover images
4. **Listen on Port**: Server ready di `http://localhost:8000`

##### **2. Image Preprocessing (PCA)**

**Executable**: `ImageProcess/preprocessing.exe`

**Proses:**

1. **Load Images**: Baca semua cover dari `data/covers/` (\*.jpg)
2. **Preprocessing**:
   - Decode JPEG → RGB
   - Convert to grayscale: `gray = 0.299*R + 0.587*G + 0.114*B`
   - Resize ke 128×128 pixels (bicubic interpolation)
   - Flatten menjadi vektor 16384 dimensi (128×128)
3. **Center Data**:
   - Hitung mean image: `mean = (1/n) * Σx_i`
   - Center: `X_centered = X - mean` (broadcast mean ke semua rows)
4. **Randomized PCA**:
   - Generate random projection: `Ω ~ N(0,1)` of size (d × l), l = k + 10
   - Approximate range: `Y = X_centered · Ω`
   - Power iteration (q=2): `Y = (X_centered · X_centered^T)^q · Y`
   - QR decomposition: `Q, R = qr(Y)`
   - Small matrix: `B = Q^T · X_centered`
   - SVD on small matrix: `B = U_small · Σ · V^T`
   - Extract top-k eigenvectors: `Uk = Q · U_small[:, :k]` (k=50)
5. **Project Images**: `coeffs = X_centered · Uk` (n × 50)
6. **Save Results**:
   ```
   image_mean.npy      # Mean image vector (16384)
   Uk.npy              # Top-50 eigenvectors (16384 × 50)
   image_coeffs.npy    # Projected coefficients (n × 50)
   eigenvalues.npy     # Eigenvalues (50)
   image_ids.json      # Mapping [idx → book_id]
   ```

**Output Console:**

```
[INFO] Loaded 523 images from data/covers/
[INFO] Computing PCA with k=50, l=60, q=2
[INFO] Randomized PCA completed in 2.3s
[INFO] Saved artifacts to data/preproc/
```

##### **3. Text Preprocessing (LSA)**

**Executable**: `TextProcess/text_preprocessing.exe`

**Proses:**

1. **Load Data**:
   - Baca `books.json` untuk metadata
   - Load semua file `.txt` dari `data/txt/`
2. **Parallel Preprocessing** (goroutines):
   - **Tokenization**:
     ```go
     text = strings.ToLower(text)
     tokens = regexp.Split(text, `[^a-zA-Z]+`)
     ```
   - **Stopword Removal**: Filter 100+ common words (the, is, a, an, ...)
   - **Stemming**: Snowball Porter stemmer
     ```
     "running" → "run"
     "happily" → "happi"
     "connections" → "connect"
     ```
3. **Vocabulary Building**:
   - Collect unique terms across all documents
   - Count document frequency: `df[term] = #{docs containing term}`
   - **Filter**:
     ```
     Keep term if: 5 ≤ df[term] ≤ 0.5 × total_docs
     ```
   - Sort by frequency descending, limit to 10,000 terms
4. **TF-IDF Matrix Construction**:
   - **Term Frequency**:
     ```
     TF[term, doc] = count[term, doc] / total_terms_in_doc
     ```
   - **Inverse Document Frequency**:
     ```
     IDF[term] = log10(D / (1 + df[term]))
     ```
   - **TF-IDF**:
     ```
     A[term, doc] = TF[term, doc] × IDF[term]
     ```
   - Sparse matrix: `map[term_idx]map[doc_idx]value`
5. **Randomized LSA (SVD)**:
   - Oversampling: l = k + 10 (k=30, l=40)
   - Random projection: `Ω ~ N(0,1)` of size (D × l)
   - `Y = A · Ω` (M × l)
   - Power iteration (q=1): `Y = (A · A^T) · Y`
   - QR decomposition: `Q, R = qr(Y)`
   - Small matrix: `B = Q^T · A` (l × D)
   - SVD on small: `B = U_small · Σ · V^T`
   - Reconstruct: `U = Q · U_small[:, :k]` (M × k)
   - Document embeddings: `D = V[:, :k] · diag(Σ)` (D × k)
6. **Save Results**:
   ```
   listKata.npy           # Vocabulary (10000 terms)
   matIDF_database.npy    # IDF vector (10000)
   U_database.npy         # Term matrix (10000 × 30)
   sigma_database.npy     # Singular values (30)
   D_database.npy         # Document embeddings (523 × 30)
   txt_metadata.json      # {"doc_id": "title"}
   ```

**Output Console:**

```
[INFO] Loaded 523 documents
[INFO] Preprocessing with 8 workers...
[INFO] Built vocabulary: 10000 terms (filtered from 47352)
[INFO] Constructed TF-IDF matrix: 10000 × 523
[INFO] Running Randomized LSA (k=30, l=40, q=1)
[INFO] LSA completed in 8.7s
[INFO] Saved artifacts to data/preproc/
```

##### **4. Server Ready**

```
[INFO] Server listening on http://localhost:8000
[INFO] Preprocessing artifacts loaded
[INFO] Ready to serve requests
```

---

#### **B. Frontend Startup**

##### **1. Development Mode**

```bash
cd src/frontend
npm install  # Install dependencies (first time only)
npm run dev  # Start Vite dev server
```

**Proses:**

1. **Vite Start**:
   - Parse `vite.config.ts`
   - Setup HMR (Hot Module Replacement)
   - Compile TypeScript → JavaScript
   - Process Tailwind CSS
2. **Proxy Configuration** (from vite.config.ts):
   ```typescript
   server: {
     proxy: {
       '/api': {
         target: 'http://localhost:8000',
         changeOrigin: true
       },
       '/static': {
         target: 'http://localhost:8000',
         changeOrigin: true
       }
     }
   }
   ```
   - Semua request ke `/api/*` di-forward ke backend
   - Semua request ke `/static/*` di-forward ke backend
3. **Dev Server Ready**:

   ```
   VITE v7.2.2  ready in 523 ms

   ➜  Local:   http://localhost:5174/
   ➜  Network: use --host to expose
   ➜  press h + enter to show help
   ```

##### **2. Initial Page Load**

**User Aksi**: Buka browser → `http://localhost:5174`

**Frontend Flow:**

1. **Browser Request**: `GET http://localhost:5174/`
2. **Vite Serve**: Send `index.html` + bundled JS/CSS
3. **React Bootstrap**:

   ```typescript
   // main.tsx
   import { StrictMode } from "react";
   import { createRoot } from "react-dom/client";
   import App from "./App.tsx";

   createRoot(document.getElementById("root")!).render(
     <StrictMode>
       <App />
     </StrictMode>
   );
   ```

4. **React Router Setup**:
   ```typescript
   // App.tsx
   <BrowserRouter>
     <Routes>
       <Route
         path="/"
         element={
           <Layout>
             <Home />
           </Layout>
         }
       />
       <Route
         path="/book/:id"
         element={
           <Layout>
             <Detail />
           </Layout>
         }
       />
     </Routes>
   </BrowserRouter>
   ```
5. **Home Component Mount**:
   ```typescript
   // Home.tsx
   useEffect(() => {
     if (!isSearchActive) loadBooks(currentPage);
   }, [currentPage, isSearchActive]);
   ```

##### **3. Data Fetching Flow**

**Frontend → Backend Communication:**

```typescript
// src/frontend/src/data/api.ts
const API_BASE = "/api"; // Proxied to http://localhost:8000/api

export const fetchBooksPage = async (page: number, size: number = 20) => {
  const response = await fetch(`${API_BASE}/books?page=${page}&size=${size}`);
  const data = await response.json();
  return data; // {books: [...], page: 1, size: 20, total: 523}
};
```

**Request Flow:**

```
Browser → http://localhost:5174/api/books?page=1&size=20
        ↓ (Vite proxy)
        → http://localhost:8000/api/books?page=1&size=20
        ↓ (Go server handler)
        → Load books.json + paginate
        ↓ (JSON response)
        ← {books: [...], page: 1, size: 20, total: 523}
        ↓ (Vite proxy)
        ← Response to browser
```

**Home.tsx Render:**

```typescript
const loadBooks = async (page: number) => {
  setLoading(true);
  const data = await fetchBooksPage(page, 20);
  setBooks(data.books);
  setTotalPages(Math.ceil(data.total / 20)); // 523 / 20 = 27 pages
  setLoading(false);
};

return (
  <div className="grid grid-cols-4 gap-4">
    {books.map((book) => (
      <BookCard key={book.id} book={book} />
    ))}
  </div>
);
```

**Browser Display**: Grid 4×5 dengan 20 buku pertama + pagination

---

#### **C. Search Flow (Full End-to-End)**

##### **1. Search by Title/Topic**

**User Aksi**: Ketik "alice" di search bar → Mode: Title → Enter

**Frontend:**

```typescript
// Navbar.tsx
const handleSearch = () => {
  onSearch(searchQuery, searchMode); // Call parent handler
};

// Home.tsx
const handleSearch = async (query: string, mode: SearchMode) => {
  const startTime = performance.now();
  setLoading(true);

  const results = await searchBooks(query, mode); // API call

  const endTime = performance.now();
  setSearchTime((endTime - startTime) / 1000);
  setBooks(results);
  setIsSearchActive(true);
  setLoading(false);
};
```

**API Call:**

```typescript
// api.ts
export const searchBooks = async (query: string, mode: SearchMode) => {
  const endpoint =
    mode === "title"
      ? `/api/search-text?query=${encodeURIComponent(query)}`
      : `/api/search-topic?query=${encodeURIComponent(query)}`;

  const response = await fetch(endpoint);
  return response.json(); // Book[] with similarity
};
```

**Backend Handler** (server.go):

```go
func searchByTitleHandler(w http.ResponseWriter, r *http.Request) {
    query := r.URL.Query().Get("query")
    query = strings.ToLower(query)

    // Load books.json
    books := loadBooks()

    var results []BookResult
    for _, book := range books {
        if strings.Contains(strings.ToLower(book.Title), query) {
            similarity := float64(len(query)) / float64(len(book.Title))
            results = append(results, BookResult{
                Book: book,
                Similarity: similarity,
            })
        }
    }

    // Sort by similarity descending
    sort.Slice(results, func(i, j int) bool {
        return results[i].Similarity > results[j].Similarity
    })

    json.NewEncoder(w).Encode(results)
}
```

**Frontend Display:**

```typescript
// Home.tsx
<div>
  <h2>Search Results for "{searchQuery}"</h2>
  <p>Search completed in {searchTime.toFixed(2)} seconds.</p>
  <div className="grid grid-cols-4 gap-4">
    {books.map((book) => (
      <BookCard book={book} showSimilarity={true} />
    ))}
  </div>
  <button onClick={handleBackToHome}>Back to Home</button>
</div>
```

##### **2. Search by Image**

**User Aksi**: Switch mode ke "Image" → Upload cover.jpg → Submit

**Frontend:**

```typescript
// Navbar.tsx
const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (file && file.type.startsWith("image/")) {
    setSelectedFile(file);
    onSearch(file, searchMode); // Pass File object
  }
};

// Home.tsx
const handleSearch = async (query: string | File, mode: SearchMode) => {
  if (mode === "image" && query instanceof File) {
    const results = await searchByImage(query);
    setBooks(results);
  }
};
```

**API Call:**

```typescript
// api.ts
export const searchByImage = async (file: File): Promise<Book[]> => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE}/search-image`, {
    method: "POST",
    body: formData,
  });

  return response.json();
};
```

**Backend Handler** (server.go):

```go
func searchImageHandler(w http.ResponseWriter, r *http.Request) {
    // Parse multipart form
    file, _, err := r.FormFile("file")
    if err != nil {
        http.Error(w, "No file uploaded", 400)
        return
    }
    defer file.Close()

    // Save to temp file
    tempPath := "/tmp/query_image.jpg"
    saveFile(file, tempPath)

    // Call ImageProcess
    results := ImageProcess.SearchImage(tempPath)
    // results: []SearchResult{ID: "1", Similarity: 0.95}

    // Map to books
    books := loadBooks()
    var response []BookResult
    for _, result := range results {
        book := findBookByID(books, result.ID)
        response = append(response, BookResult{
            Book: book,
            Similarity: result.Similarity,
        })
    }

    json.NewEncoder(w).Encode(response)
}
```

**Image Search Logic** (ImageProcess/image_search.go):

```go
func SearchImage(queryPath string) []SearchResult {
    // 1. Load query image
    queryImg := loadAndPreprocessImage(queryPath)  // 128×128 grayscale
    queryVec := flatten(queryImg)  // (16384)

    // 2. Load PCA artifacts
    mean := loadVector("data/preproc/image_mean.npy")
    Uk := loadMatrix("data/preproc/Uk.npy")  // (16384 × 50)
    coeffs := loadMatrix("data/preproc/image_coeffs.npy")  // (n × 50)
    ids := loadJSON("data/preproc/image_ids.json")

    // 3. Center query
    queryVec = queryVec - mean

    // 4. Project to PCA space
    queryCoeffs := matmul(queryVec, Uk)  // (1 × 50)

    // 5. Compute cosine similarity
    var results []SearchResult
    for i := 0; i < coeffs.Rows; i++ {
        sim := cosineSimilarity(queryCoeffs, coeffs.Row(i))
        results = append(results, SearchResult{
            ID: ids[i],
            Similarity: sim,
        })
    }

    // 6. Sort and return top-k
    sort.Slice(results, func(i, j int) bool {
        return results[i].Similarity > results[j].Similarity
    })
    return results[:5]
}
```

**Frontend Display**: Same grid dengan similarity scores

##### **3. Search by Document**

**User Aksi**: Switch mode ke "Document" → Upload declaration.txt → Submit

**Frontend:**

```typescript
// Home.tsx
const handleSearch = async (query: string | File, mode: SearchMode) => {
  if (mode === "document" && query instanceof File) {
    const results = await searchByDocument(query);
    setBooks(results);
  }
};
```

**API Call:**

```typescript
// api.ts
export const searchByDocument = async (file: File): Promise<Book[]> => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE}/search-text-file?k=5`, {
    method: "POST",
    body: formData,
  });

  return response.json();
};
```

**Backend Handler** (server.go):

```go
func searchTextFileHandler(w http.ResponseWriter, r *http.Request) {
    // Parse file upload
    file, _, err := r.FormFile("file")
    if err != nil {
        http.Error(w, "No file uploaded", 400)
        return
    }
    defer file.Close()

    // Save to temp
    tempPath := "/tmp/query_document.txt"
    saveFile(file, tempPath)

    // Get k parameter
    k := r.URL.Query().Get("k")
    if k == "" {
        k = "5"
    }

    // Call text_preprocessing.exe search-file
    cmd := exec.Command("./TextProcess/text_preprocessing.exe",
                        "search-file", tempPath, k)
    output, err := cmd.Output()
    if err != nil {
        http.Error(w, "Search failed", 500)
        return
    }

    // Parse JSON output
    var matches []Match  // {"id": "1", "similarity": 0.95}
    json.Unmarshal(output, &matches)

    // Map to books
    books := loadBooks()
    var response []BookResult
    for _, match := range matches {
        book := findBookByID(books, match.ID)
        response = append(response, BookResult{
            Book: book,
            Similarity: match.Similarity,
        })
    }

    json.NewEncoder(w).Encode(response)
}
```

**Text Search Logic** (TextProcess/search_query.go):

```go
func runSearchFile(filePath string, k int) {
    // 1. Read query text
    queryText := readFile(filePath)

    // 2. Preprocess (same as corpus)
    tokens := PreprocessText(queryText)  // tokenize, stem, stopword removal

    // 3. Load artifacts
    vocab := loadStringList("data/preproc/listKata.npy")
    idf := loadVector("data/preproc/matIDF_database.npy")
    U := loadMatrix("data/preproc/U_database.npy")  // (M × 30)
    sigma := loadVector("data/preproc/sigma_database.npy")  // (30)
    D := loadMatrix("data/preproc/D_database.npy")  // (N × 30)
    metadata := loadJSON("data/preproc/txt_metadata.json")

    // 4. Build query TF-IDF
    counts := make(map[string]int)
    for _, token := range tokens {
        counts[token]++
    }

    queryVec := make([]float64, len(vocab))
    totalTerms := float64(len(tokens))
    for i, term := range vocab {
        if count, exists := counts[term]; exists {
            tf := float64(count) / totalTerms
            queryVec[i] = tf * idf[i]
        }
    }

    // 5. Project to LSA space
    // q_projected = (q^T · U) / sigma
    temp := matmul(queryVec, U)  // (1 × 30)
    queryProjected := make([]float64, 30)
    for i := 0; i < 30; i++ {
        queryProjected[i] = temp[i] / sigma[i]
    }

    // 6. Compute cosine similarity
    var results []SearchResult
    for i := 0; i < D.Rows; i++ {
        sim := cosineSimilarity(queryProjected, D.Row(i))
        results = append(results, SearchResult{
            ID: metadata[i].ID,
            Similarity: sim,
        })
    }

    // 7. Sort and return top-k
    sort.Slice(results, func(i, j int) bool {
        return results[i].Similarity > results[j].Similarity
    })

    // 8. Output JSON to stdout
    output := struct {
        Matches []SearchResult `json:"matches"`
    }{Matches: results[:k]}
    json.NewEncoder(os.Stdout).Encode(output)
}
```

**Frontend Display**:

```
Search Results for "declaration.txt"
Search completed in 1.23 seconds.

[Book Card 1: Declaration of Independence - 94% similarity]
[Book Card 2: Federalist Papers - 78% similarity]
[Book Card 3: Constitution - 65% similarity]
```

---

#### **D. Detail Page & Recommendations**

**User Aksi**: Klik book card "Alice's Adventures in Wonderland"

**Frontend:**

```typescript
// BookCard.tsx
const handleClick = () => {
  navigate(`/book/${book.id}`);
};

// React Router
<Route path="/book/:id" element={<Detail />} />;
```

**Detail Component Load:**

```typescript
// Detail.tsx
useEffect(() => {
  const loadData = async () => {
    setLoading(true);

    // Parallel fetch
    const [bookData, recsData] = await Promise.all([
      fetchBook(id),
      fetchRecommendations(id, 5),
    ]);

    setBook(bookData);
    setRecommendations(recsData);
    setLoading(false);
  };

  loadData();
}, [id]);
```

**API Calls:**

```typescript
// api.ts
export const fetchBook = async (id: string): Promise<Book> => {
  const response = await fetch(`${API_BASE}/book/${id}`);
  return response.json();
};

export const fetchRecommendations = async (id: string, k: number = 5) => {
  const response = await fetch(`${API_BASE}/recommend/${id}?k=${k}`);
  return response.json();
};
```

**Backend Handlers:**

```go
// Get book detail
func getBookHandler(w http.ResponseWriter, r *http.Request) {
    id := mux.Vars(r)["id"]

    // Load metadata
    books := loadBooks()
    book := findBookByID(books, id)

    // Load full content
    content := readFile(fmt.Sprintf("data/txt/%s.txt", id))
    book.Content = content

    json.NewEncoder(w).Encode(book)
}

// Get recommendations
func recommendHandler(w http.ResponseWriter, r *http.Request) {
    id := mux.Vars(r)["id"]
    k := getQueryInt(r, "k", 5)

    // Load D_database
    D := loadMatrix("data/preproc/D_database.npy")
    metadata := loadJSON("data/preproc/txt_metadata.json")

    // Find query book index
    queryIdx := findIndexByID(metadata, id)
    queryVec := D.Row(queryIdx)

    // Compute similarity with all others
    var results []SearchResult
    for i := 0; i < D.Rows; i++ {
        if i == queryIdx {
            continue  // Skip self
        }
        sim := cosineSimilarity(queryVec, D.Row(i))
        results = append(results, SearchResult{
            ID: metadata[i].ID,
            Similarity: sim,
        })
    }

    // Sort and return top-k
    sort.Slice(results, func(i, j int) bool {
        return results[i].Similarity > results[j].Similarity
    })

    // Map to books
    books := loadBooks()
    var response []BookResult
    for i := 0; i < k && i < len(results); i++ {
        book := findBookByID(books, results[i].ID)
        response = append(response, BookResult{
            Book: book,
            Similarity: results[i].Similarity,
        })
    }

    json.NewEncoder(w).Encode(response)
}
```

**Frontend Render:**

```typescript
// Detail.tsx
return (
  <div className="grid grid-cols-2 gap-8">
    {/* Left: Cover + Metadata */}
    <div>
      <img src={book.cover_image} alt={book.title} />
      <h1>{book.title}</h1>
      <p>{book.author}</p>
    </div>

    {/* Right: Content + Synopsis */}
    <div className="overflow-y-scroll max-h-screen">
      <h2>Synopsis</h2>
      <p>{book.synopsis}</p>

      <h2>Full Content</h2>
      <pre>{book.content}</pre>
    </div>

    {/* Bottom: Recommendations */}
    <div className="col-span-2">
      <h2>Recommended Books</h2>
      <div className="flex overflow-x-scroll gap-4">
        {recommendations.map((rec) => (
          <BookCard book={rec} showSimilarity={true} />
        ))}
      </div>
    </div>
  </div>
);
```

---

#### **E. Back to Home Flow**

**User Aksi**: Klik "Back to Home" button dari search results

**Frontend:**

```typescript
// Home.tsx
const handleBackToHome = () => {
  setIsSearchActive(false);
  setSearchQuery("");
  setCurrentPage(1);
  // Trigger useEffect → loadBooks(1)
};

useEffect(() => {
  if (!isSearchActive) {
    loadBooks(currentPage);
  }
}, [currentPage, isSearchActive]);
```

**Effect Cascade:**

1. `setIsSearchActive(false)` → trigger useEffect
2. `loadBooks(1)` called → fetch `/api/books?page=1&size=20`
3. Backend returns `{books: [...], total: 523}`
4. Frontend sets:
   - `setBooks(data.books)` → display first 20 books
   - `setTotalPages(Math.ceil(523/20))` → pagination shows 27 pages
5. Pagination component re-renders with `totalPages > 1`

**Restored State:**

- Grid 4×5 dengan pagination
- Search bar cleared
- No search timer displayed
- Normal "Accio Books" title

---

### 5. Dasar Teori

#### **5.1 Eigenvalue dan Eigenvector**

Eigenvalue dan eigenvector merupakan konsep fundamental dalam aljabar linear yang menjelaskan bagaimana suatu transformasi linear bekerja terhadap arah tertentu dalam ruang vektor. Untuk sebuah matriks persegi A, suatu vektor tak-nol v disebut eigenvector jika transformasi Av menghasilkan vektor yang masih searah dengan v, sehingga memenuhi persamaan Av = λv, dengan λ merupakan eigenvalue yang menunjukkan faktor skala perubahan arah tersebut. Eigenvalue diperoleh dengan menyelesaikan persamaan karakteristik det(A - λI) = 0, dan eigenvectornya ditemukan dengan menyelesaikan (A - λI)v = 0.

Secara geometris, eigenvector menunjukkan arah yang dipertahankan oleh transformasi matriks, sedangkan eigenvalue menggambarkan seberapa besar arah tersebut diregangkan atau diperkecil. Dalam konteks data seperti gambar, eigenvector dapat menunjukkan arah variasi terbesar pada data, sementara eigenvalue menunjukkan besar variasinya. Pada aplikasi Accio Books, konsep ini digunakan dalam PCA untuk menemukan komponen utama dari gambar cover buku, di mana eigenvector dengan eigenvalue terbesar merepresentasikan fitur visual yang paling dominan dan informatif untuk membedakan antara satu cover dengan cover lainnya.

#### **5.2 Singular Value Decomposition (SVD)**

Singular Value Decomposition (SVD) merupakan teknik dekomposisi matriks yang lebih umum dibandingkan eigendecomposition. Untuk matriks data X dengan dimensi m×n, SVD menuliskan X = UΣV^T, di mana U adalah matriks left singular vectors, Σ adalah matriks diagonal berisi singular values, dan V adalah matriks right singular vectors. Singular values merupakan akar dari eigenvalue matriks X^T X atau XX^T, sehingga tetap membawa informasi terkait variasi data.

Dalam konteks PCA, kolom-kolom dari V merepresentasikan principal components yang menunjukkan fitur-fitur utama dari data. Pada aplikasi ini, SVD digunakan dalam dua konteks utama: pertama, untuk dekomposisi matriks gambar dalam PCA yang menghasilkan eigenfaces untuk pencarian visual, dan kedua, untuk dekomposisi matriks TF-IDF dalam LSA yang menghasilkan representasi semantik dokumen untuk pencarian teks. SVD memungkinkan reduksi dimensi yang efisien sambil mempertahankan informasi penting, sehingga pencarian dapat dilakukan pada ruang dimensi rendah yang lebih cepat dan efisien tanpa kehilangan akurasi signifikan.

#### **5.3 Alasan Penggunaan SVD Dibandingkan Eigendecomposition**

SVD lebih cocok digunakan dalam aplikasi Accio Books karena dataset gambar dan teks direpresentasikan sebagai matriks berdimensi besar yang tidak selalu berbentuk persegi. PCA tradisional dengan eigendecomposition memerlukan perhitungan eigen terhadap matriks kovarians X^T X yang berdimensi sangat besar dan sensitif terhadap kesalahan numerik, terutama ketika jumlah fitur jauh melebihi jumlah sampel seperti pada dataset gambar dengan resolusi tinggi atau corpus teks dengan vocabulary besar.

Sebaliknya, SVD dapat bekerja langsung pada matriks X tanpa perlu membentuk matriks kovarians, sehingga lebih stabil, efisien, dan mampu menangani data berukuran tinggi namun dengan jumlah sampel terbatas. Dalam implementasi aplikasi ini, penggunaan Randomized SVD lebih jauh meningkatkan efisiensi komputasi dengan kompleksitas O(mnk²) dibandingkan O(min(m²n, mn²)) untuk SVD standar, di mana k adalah jumlah komponen yang dipertahankan. Oleh karena itu, PCA modern hampir selalu menggunakan SVD karena lebih aman secara numerik, lebih fleksibel, dan dapat diselesaikan dalam waktu yang jauh lebih singkat untuk dataset besar.

#### **5.4 Representasi Fitur Utama oleh Eigenvector Matriks Covariance**

Matriks covariance C = (1/n)X^T X menggambarkan tingkat korelasi antar fitur dalam data. Eigenvector dari matriks covariance menunjukkan arah dengan variasi terbesar (principal directions), yaitu pola dominan yang timbul dari distribusi data. Sementara itu, eigenvalue-nya menunjukkan seberapa besar variasi yang tertangkap pada arah tersebut. Pada data gambar atau teks, arah dengan variasi terbesar biasanya mencerminkan struktur penting seperti kontur wajah pada citra atau distribusi kata pada teks.

Dalam aplikasi Accio Books, eigenvector dari matriks covariance gambar cover (yang diperoleh melalui SVD) membentuk basis baru yang disebut eigenfaces, yaitu representasi kompak dari fitur visual dominan. Setiap gambar cover kemudian dapat diproyeksikan ke ruang eigenface ini menghasilkan koefisien yang jauh lebih rendah dimensinya (dari 16384 piksel menjadi hanya 50 koefisien) namun tetap mempertahankan informasi visual esensial. Demikian pula, pada pencarian teks, eigenvector dari matriks TF-IDF membentuk ruang semantik latent di mana dokumen dengan topik serupa memiliki representasi yang berdekatan. Dengan demikian, eigenvector matriks covariance dapat digunakan sebagai fitur utama yang kompak dan informatif untuk pencarian yang efisien dan akurat.

#### **5.5 Keterbatasan PCA Berbasis SVD untuk Pencarian Gambar**

Meskipun PCA berbasis SVD banyak digunakan dan memberikan hasil yang baik untuk berbagai aplikasi, pendekatan ini memiliki beberapa keterbatasan untuk pencarian gambar. PCA hanya mampu menangkap variasi linear, sehingga kurang efektif pada dataset gambar dengan pola non-linear yang kompleks seperti tekstur rumit, pencahayaan bervariasi, atau bentuk objek yang tidak seragam. Metode ini juga sensitif terhadap transformasi geometris seperti rotasi, translasi, dan perubahan skala, sehingga dua gambar yang secara semantik sama namun dengan orientasi berbeda dapat memiliki representasi PCA yang berbeda jauh.

Selain itu, PCA tidak mengutamakan fitur lokal yang penting, misalnya detail kecil pada wajah atau elemen spesifik dalam cover buku, karena PCA bekerja secara global pada seluruh piksel gambar. Pendekatan ini juga mengasumsikan bahwa variasi terbesar dalam data adalah yang paling informatif, padahal dalam beberapa kasus variasi tersebut bisa jadi noise atau variasi yang tidak relevan dengan tugas pencarian. Dalam konteks aplikasi Accio Books, keterbatasan ini berarti bahwa pencarian gambar menggunakan PCA mungkin kurang optimal untuk kueri dengan transformasi atau pencahayaan yang berbeda, meskipun masih memberikan hasil yang reasonable untuk pencarian berbasis kesamaan visual global. Oleh karena itu, untuk aplikasi yang memerlukan ketelitian tinggi terhadap detail lokal atau yang memiliki struktur non-linear yang kompleks, metode berbasis deep learning atau embedding non-linear seperti CNN atau Vision Transformers menawarkan kinerja yang lebih baik, meskipun dengan biaya komputasi yang jauh lebih tinggi.

---
