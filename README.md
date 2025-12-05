[![Review Assignment Due Date](https://classroom.github.com/assets/deadline-readme-button-22041afd0340ce965d47ae6ef1cefeee28c7c493a6346c4f15d667ab976d596c.svg)](https://classroom.github.com/a/WQhgEYKW)

# Algeo2-APA — Book Search & Recommendation System

> Tugas Besar 2 Aljabar Linier dan Geometri

A web application for searching and recommending books using linear algebra techniques (image similarity, text search, and topic analysis). Built with React frontend and Go backend, featuring Docker deployment for reproducible setup.

## Features

- **Image-based Search** — Upload book cover images to find similar books
- **Text Search** — Search by book title using TF-IDF and cosine similarity
- **Topic Search** — Find books by topic/genre using SVD decomposition
- **Recommendations** — Get personalized book recommendations
- **523 Books Dataset** — Preprocessed metadata and cover images included

## Tech Stack

- **Frontend**: React + Vite, running on port `5173`
- **Backend**: Go + Gin framework, running on port `8000`
- **Search Algorithms**: Custom Go binaries for image/text preprocessing
- **Deployment**: Docker + Docker Compose

## Quick Start — Docker (recommended)

Prerequisites: Docker Desktop (Windows/Mac) or Docker Engine + Compose (Linux).

1. Clone and go into the repo:

```bash
git clone <repo-url>
cd algeo2-apa
```

2. Ensure `data/` contains `books.json`, `covers/`, and other assets. (If `preproc` files are missing the container may generate or run preprocessing.)

3. Build and start services:

```bash
docker-compose up -d
```

4. Access the application:

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8000/
- **Health check**: http://localhost:8000/ → `{"message":"Backend is running"}`

5. Stop services:

```bash
docker-compose down
```

---

## Developing Locally (without Docker)

### Backend

Prerequisites: Go 1.21+ installed

```powershell
cd src/backend
go run server.go
```

The backend will start on `http://localhost:8000`. On first run, it may build preprocessing binaries automatically.

### Frontend

Prerequisites: Node.js 18+ and npm

```powershell
cd src/frontend
npm install
npm run dev
```

Frontend will be available at `http://localhost:5173`. The app connects to backend via `BASE_URL` configured in `src/frontend/src/data/api.ts`.

---

## Project Structure

```
root
├── data/                    # Dataset and preprocessed files
│   ├── books.json          # Book metadata (523 books)
│   ├── covers/             # Book cover images
│   ├── txt/                # Book text samples
│   └── preproc/            # Preprocessed matrices (SVD, TF-IDF)
├── src/
│   ├── backend/            # Go server + search binaries
│   └── frontend/           # React + Vite app
├── docs/                   # Documentation
├── test/                   # Test files
├── docker-compose.yml      # Docker orchestration
└── README.md
```

---

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | GET | Health check |
| `/api/books` | GET | List all books (paginated) |
| `/api/books/:id` | GET | Get book details |
| `/api/search-image` | POST | Search by image upload |
| `/api/search-text` | GET | Search by title |
| `/api/search-topic` | GET | Search by topic |
| `/api/recommend` | GET | Get recommendations |

---

## Configuration

### Environment Variables

- `SKIP_BUILD=1` — Skip rebuilding binaries at startup (useful in Docker)
- `DATA_DIR` — Path to data directory (default: auto-detected)

### Ports

- Backend: `8000` (fixed)
- Frontend: `5173` (fixed)

**Note**: For production, configure CORS in `src/backend/server.go` to use specific allowed origins instead of `*`.

---

## Useful Commands

```powershell
# View running containers
docker ps

# Check logs
docker logs algeo2-backend --tail 50
docker logs algeo2-frontend --tail 50

# Restart services
docker-compose restart

# Stop and remove containers
docker-compose down

# Rebuild after code changes
docker-compose up -d --build

# Kill process using a port (if needed)
Get-NetTCPConnection -LocalPort 8000 | Select-Object -ExpandProperty OwningProcess
Stop-Process -Id <PID> -Force
```

---

## Authors

**Team APA** — Linear Algebra and Geometry Project, ITB

Disusun Oleh :

- 13524087 Muhammad Fakhry Zaki
- 13524090 Nashiruddin Akram
- 13524093 Reinsen Silitonga

---

**Assignment**: [![Review Assignment Due Date](https://classroom.github.com/assets/deadline-readme-button-22041afd0340ce965d47ae6ef1cefeee28c7c493a6346c4f15d667ab976d596c.svg)](https://classroom.github.com/a/WQhgEYKW)

