# Warung TOC — Web-Based Food Ordering System & Admin CMS

Aplikasi pemesanan makanan & minuman berbasis web untuk **Warung TOC** lengkap dengan:
- **Customer Web App**: Katalog menu, filter kategori, pencarian, status stok real-time (`Tersedia`, `Stok Terbatas`, `Habis`), keranjang tersimpan di `localStorage`, checkout cepat **tanpa akun/login** (cukup masukkan nama pemesan), halaman konfirmasi pesanan, dan pelacakan status pesanan.
- **Admin CMS**: Login JWT, Dashboard operasional, CRUD Produk (upload foto ke Local Storage atau Cloudinary opsional), CRUD Kategori, Manajemen Stok & Riwayat Mutasi Stok, Manajemen Pesanan (ubah status, pembatalan otomatis mengembalikan stok sekali), serta Pengaturan Warung & Log Notifikasi Telegram.
- **Notifikasi Telegram (Outbound)**: Pengiriman otomatis notifikasi pesanan baru, pembatalan pesanan, dan peringatan stok menipis dari backend, dilengkapi logging (`notification_logs`) dan fitur kirim ulang jika terjadi gangguan.

---

## Teknologi

| Bagian | Teknologi |
|---|---|
| Frontend | React 19 + TypeScript + Vite + Tailwind CSS v4 |
| Backend | Node.js + Express + TypeScript + Zod |
| Database | MongoDB (Mongoose) + `mongodb-memory-server` (opsional dev/test) |
| Autentikasi | JWT (`Bearer` / HttpOnly cookie) + `bcryptjs` |
| Image Storage | Local Storage (`backend/uploads/`) default, opsional Cloudinary |
| Notifikasi | Telegram Bot API (outbound dari backend) |
| Deployment | Docker & Docker Compose |

---

## Struktur Proyek

```text
WarunkTOC/
├── backend/                # Express TypeScript REST API
│   ├── src/
│   │   ├── config/         # env, koneksi DB, multer & Cloudinary
│   │   ├── controllers/    # Public & Admin controllers
│   │   ├── middleware/     # Auth JWT, rate limit, sanitasi, error handler
│   │   ├── models/         # Mongoose schemas (admins, categories, products, orders, stock_logs, notification_logs, settings)
│   │   ├── routes/         # Public & Admin routes
│   │   ├── services/       # Order (atomic stock + idempotency), Stock, Telegram, Seed
│   │   └── utils/          # Format Rupiah, WIB, status stok
│   ├── tests/              # Integration tests (Vitest + Supertest)
│   └── Dockerfile
├── frontend/               # React TypeScript + Vite + Tailwind CSS
│   ├── src/
│   │   ├── api/            # Typed API client
│   │   ├── components/     # Komponen Customer, Admin, dan Common
│   │   ├── context/        # CartContext, AuthContext, ToastContext
│   │   └── pages/          # Halaman Customer & Admin CMS
│   ├── entrypoint.sh       # Inject VITE_API_URL saat runtime & jalankan serve di port 3002
│   └── Dockerfile
└── docker-compose.yml
```

---

## Cara Menjalankan Secara Lokal (Development)

### 1. Konfigurasi Environment Backend

Salin `backend/.env.example` menjadi `backend/.env`:

```bash
cp backend/.env.example backend/.env
```

Lalu sesuaikan isinya:
- **Menggunakan MongoDB Atlas / Lokal**: isi `MONGODB_URI` dan biarkan `USE_MEMORY_DB=false`.
- **Mode Cepat Tanpa Install MongoDB Lokal (Testing/Demo)**: ubah `USE_MEMORY_DB=true` (otomatis menjalankan `mongodb-memory-server` + seed katalog contoh).
- **Telegram Bot**: isi `TELEGRAM_BOT_TOKEN` dan `TELEGRAM_CHAT_ID`. Jika dikosongkan, pesanan tetap tersimpan normal dan kegagalan notifikasi dicatat di `notification_logs`.
- **Cloudinary (Opsional)**: isi `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, dan `CLOUDINARY_API_SECRET`. Jika dikosongkan, foto otomatis disimpan di `backend/uploads/`.

### 2. Install Dependensi

```bash
npm --prefix backend install
npm --prefix frontend install
```

### 3. Seed Data Awal (Opsional jika pakai MongoDB Atlas/Lokal)

```bash
npm run seed
```

Akun admin default (dapat diubah lewat `.env`):
- **Username**: `admin`
- **Password**: `admin123`

### 4. Jalankan Backend & Frontend

Terminal 1 (Backend — `http://localhost:5002`):
```bash
npm run dev:backend
```

Terminal 2 (Frontend — `http://localhost:3002`):
```bash
npm run dev:frontend
```

- Halaman Pelanggan: `http://localhost:3002`
- Halaman Admin CMS: `http://localhost:3002/admin/login`

---

## Menjalankan Pengujian & Build

```bash
# Build backend & frontend
npm run build

# Jalankan integration test backend (otomatis memakai mongodb-memory-server)
npm run test:backend
```

---

## Deployment di Server (Docker + Cloudflare Tunnel, Tanpa Nginx)

- **Backend Dockerfile** (`bintangsinaga/warungtoc-backend:latest`): multi-stage build TypeScript, menggunakan `dumb-init`, non-root user (`appuser`), healthcheck `/api/health`, volume persisten `warungtoc_uploads:/app/uploads`, dan port **5002** (`127.0.0.1:5002:5002`).
- **Frontend Dockerfile** (`bintangsinaga/warungtoc-frontend:latest`): multi-stage build Vite tanpa hardcode `VITE_API_URL`, menggunakan `serve` (tanpa Nginx) di port internal **80** (dipetakan ke port host **3002**: `3002:80`), dengan runtime env injection melalui `entrypoint.sh` → `/app/dist/env-config.js`.
- **External Networks**: terhubung ke `backend_net` dan `frontend_net` yang sudah ada di server.

### Jalankan dengan Docker Compose

```bash
docker compose pull && docker compose up -d
# atau build lokal:
docker compose up -d --build
```

### Pengaturan Cloudflare Tunnel

- **Frontend**: `http://warungtoc_frontend:80` (di `frontend_net`) atau `http://localhost:3002`
- **Backend**: `http://warungtoc_backend:5002` (di `frontend_net`) atau `http://127.0.0.1:5002`

Pastikan environment production sudah diisi:
- `./frontend/.env`: `VITE_API_URL=https://api-toc.domainanda.com`
- `./backend/.env`: `PORT=5002`, `NODE_ENV=production`, `USE_MEMORY_DB=false`, `MONGODB_URI=...`, `CORS_ORIGIN=https://toc.domainanda.com`
