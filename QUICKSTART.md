# Quick Start dengan Docker

Cara tercepat untuk menjalankan aplikasi ini menggunakan Docker:

```bash
# 1. Clone repository
git clone <repository-url>
cd algeo2-apa

# 2. Pastikan data folder sudah ada dengan books.json, covers/, dll

# 3. Build dan jalankan dengan Docker Compose
docker-compose up -d

# 4. Akses aplikasi
# Frontend: http://localhost:5173
# Backend API: http://localhost:8000
```

Untuk detail lengkap, lihat [DOCKER.md](DOCKER.md)

## Perintah Berguna

```bash
# Lihat status containers
docker ps

# Lihat logs
docker logs algeo2-backend
docker logs algeo2-frontend

# Stop aplikasi
docker-compose down

# Rebuild setelah perubahan code
docker-compose build
docker-compose up -d
```
