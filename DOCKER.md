# Docker Deployment Guide

Aplikasi ini telah dikontainerisasi menggunakan Docker dan dapat dijalankan dengan mudah menggunakan Docker Compose.

## Prasyarat

- Docker Desktop (Windows/Mac) atau Docker Engine (Linux)
- Docker Compose (biasanya sudah termasuk dalam Docker Desktop)

## Struktur Docker

Aplikasi ini terdiri dari 2 service:
- **Backend**: Go server (port 8000) dengan preprocessing binaries
- **Frontend**: React + Vite app dengan Nginx (port 5173)

## Cara Menjalankan

### 1. Build dan Start Semua Services

```bash
docker-compose up -d
```

Perintah ini akan:
- Build image untuk backend dan frontend
- Membuat network untuk komunikasi antar container
- Mount data folder (books, covers, preprocessing files)
- Start semua services di background

### 2. Melihat Status Container

```bash
docker ps
```

Anda akan melihat 2 containers:
- `algeo2-backend` - running on port 8000
- `algeo2-frontend` - running on port 5173

### 3. Mengakses Aplikasi

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8000
- **API Health Check**: http://localhost:8000/ (returns `{"message": "Backend is running"}`)

### 4. Melihat Logs

**Backend logs:**
```bash
docker logs algeo2-backend
```

**Frontend logs:**
```bash
docker logs algeo2-frontend
```

**Follow logs (real-time):**
```bash
docker logs -f algeo2-backend
```

### 5. Stop Services

```bash
docker-compose down
```

### 6. Rebuild (Jika Ada Perubahan Code)

**Rebuild semua:**
```bash
docker-compose build
docker-compose up -d
```

**Rebuild hanya backend:**
```bash
docker-compose build backend
docker-compose up -d
```

**Rebuild hanya frontend:**
```bash
docker-compose build frontend
docker-compose up -d
```

## Konfigurasi

### Port

Port yang digunakan (sesuai spesifikasi, tidak diubah):
- Backend: `8000`
- Frontend: `5173`

### Environment Variables

Backend environment variables (di `docker-compose.yml`):
- `GIN_MODE=release` - Production mode untuk Gin framework
- `SKIP_BUILD=1` - Skip rebuilding binaries (sudah di-build saat Docker build)

### Volumes

Data folder (`./data`) di-mount ke container backend untuk:
- `books.json` - Metadata buku
- `covers/` - Cover images
- `txt/` - Text files buku
- `preproc/` - Preprocessing files (eigenvalues, coefficients, dll)

## Troubleshooting

### Container tidak start

```bash
docker-compose logs backend
docker-compose logs frontend
```

### Port sudah digunakan

Jika port 8000 atau 5173 sudah digunakan, stop process yang menggunakan port tersebut:

**Windows PowerShell:**
```powershell
# Cari process di port 8000
Get-NetTCPConnection -LocalPort 8000 | Select-Object OwningProcess
# Kill process (ganti <PID> dengan process id)
Stop-Process -Id <PID> -Force

# Atau untuk port 5173
Get-NetTCPConnection -LocalPort 5173 | Select-Object OwningProcess
Stop-Process -Id <PID> -Force
```

### Rebuild dari awal (clean build)

```bash
# Stop dan hapus containers, networks, dan images
docker-compose down --rmi all

# Rebuild dan start
docker-compose build --no-cache
docker-compose up -d
```

### Data tidak muncul

Pastikan folder `data` berisi:
- `books.json`
- `covers/` dengan file-file gambar
- `preproc/` dengan preprocessing files

Volume akan otomatis ter-mount ke container backend di `/data`.

## Arsitektur Docker

### Backend Dockerfile

Multi-stage build:
1. **Builder stage**: Build Go binaries (server, image_preprocessing, text_preprocessing)
2. **Runtime stage**: Alpine image dengan binaries yang sudah di-build

### Frontend Dockerfile

Multi-stage build:
1. **Builder stage**: Node.js untuk build React app
2. **Runtime stage**: Nginx untuk serve static files

### Docker Compose

Orchestrasi 2 services dengan:
- Shared network untuk komunikasi internal
- Volume mount untuk data persistence
- Port mapping untuk akses eksternal
- Restart policy untuk high availability

## Testing API

### Manual Testing dengan curl/Invoke-RestMethod

**Ping:**
```bash
curl http://localhost:8000/
```

**List books:**
```bash
curl http://localhost:8000/api/books?page=1&size=5
```

**Search by title:**
```bash
curl "http://localhost:8000/api/search-text?query=alice"
```

**Search by topic:**
```bash
curl "http://localhost:8000/api/search-topic?query=adventure"
```

## Notes

- Containers akan otomatis restart jika crash (restart policy: `unless-stopped`)
- Data di-persist melalui volume mount, tidak hilang saat container restart
- Untuk development, gunakan `docker-compose logs -f` untuk monitoring
- Untuk production, pertimbangkan untuk set resource limits di docker-compose.yml
