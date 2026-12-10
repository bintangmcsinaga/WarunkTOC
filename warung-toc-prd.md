# PRODUCT REQUIREMENTS DOCUMENT (PRD)
# Warung TOC

**Product Type:** Web-Based Food Ordering System  
**Product Name:** Warung TOC  
**Version:** 1.0  
**Platform:** Responsive Web Application

---

## 1. Project Overview

### 1.1 Deskripsi Produk

Warung TOC merupakan aplikasi pemesanan makanan dan minuman berbasis web yang memungkinkan pelanggan melihat daftar menu, memeriksa ketersediaan produk, dan melakukan pemesanan secara langsung tanpa perlu membuat akun atau melakukan login.

Untuk melakukan pemesanan, pelanggan hanya perlu memasukkan nama sebagai identitas pemesan, memilih produk, menentukan jumlah pesanan, dan melakukan konfirmasi.

Sistem juga menyediakan Content Management System (CMS) khusus admin untuk mengelola produk, harga, kategori, ketersediaan stok, dan pesanan yang masuk.

Setiap pesanan baru akan secara otomatis dikirimkan ke Telegram melalui Telegram Bot sehingga pihak Warung TOC dapat menerima informasi pesanan secara real-time.

### 1.2 Tujuan Produk

1. Mempermudah pelanggan melakukan pemesanan tanpa proses registrasi.
2. Menyediakan katalog makanan dan minuman yang informatif.
3. Memungkinkan admin mengelola menu dan stok melalui CMS.
4. Mengurangi risiko pemesanan produk yang stoknya sudah habis.
5. Mempercepat penerimaan informasi pesanan melalui Telegram.
6. Menyediakan sistem pengelolaan pesanan yang sederhana dan mudah digunakan.

### 1.3 Target Pengguna

**Pelanggan**
- Pengunjung yang ingin memesan produk Warung TOC.
- Tidak diwajibkan memiliki akun.
- Hanya perlu memasukkan nama untuk melakukan pemesanan.

**Admin**
- Pengelola Warung TOC.
- Bertanggung jawab mengelola menu, stok, harga, dan pesanan.

---

## 2. Technology Stack

Rekomendasi teknologi:

| Komponen | Teknologi |
|---|---|
| Frontend | React.js + Vite |
| Styling | Tailwind CSS |
| Backend | Node.js + Express.js |
| Database | MongoDB |
| Authentication | JWT |
| Notification | Telegram Bot API |
| API Communication | REST API |
| Deployment | Docker |
| Image Storage | Local Storage / Cloudinary |

Arsitektur menggunakan pendekatan frontend dan backend terpisah.

---

## 3. System Architecture

### 3.1 High-Level Architecture

Pelanggan mengakses frontend untuk melihat menu dan melakukan pemesanan.

Backend bertanggung jawab untuk memvalidasi pesanan, memeriksa stok, menyimpan transaksi ke MongoDB, dan mengirimkan notifikasi melalui Telegram Bot.

Admin mengakses CMS untuk mengelola seluruh data operasional.

Alur sistem:

```text
Customer → Frontend → Backend API → MongoDB
Backend API → Telegram Bot API → Telegram Admin Group
Admin → CMS → Backend API → MongoDB
```

### 3.2 Telegram Integration

Integrasi Telegram menggunakan Telegram Bot API.

Ketika pesanan baru dibuat:

1. Backend menerima permintaan pesanan.
2. Backend melakukan validasi produk dan stok.
3. Pesanan disimpan ke database.
4. Backend mengirimkan notifikasi ke Telegram.
5. Admin menerima informasi pesanan.

Notifikasi Telegram harus dikirim dari backend, bukan frontend, agar Bot Token tidak terekspos kepada pelanggan.

---

## 4. Functional Requirements

## 4.1 Customer Web Application

### A. Landing Page

Halaman utama menjadi tempat pelanggan melihat informasi dan katalog Warung TOC.

Fitur:
- Menampilkan identitas dan branding Warung TOC.
- Menampilkan daftar kategori produk.
- Menampilkan produk yang tersedia.
- Menampilkan harga produk.
- Menampilkan status ketersediaan produk.
- Menyediakan akses ke keranjang pesanan.
- Menyediakan informasi operasional warung.

### B. Product Catalog

Pelanggan dapat melihat seluruh produk yang tersedia.

Informasi setiap produk:
- Nama produk.
- Foto produk.
- Deskripsi produk.
- Harga produk.
- Kategori.
- Status stok.

Status produk:
- **Tersedia:** Produk dapat dipesan.
- **Stok Terbatas:** Produk masih tersedia tetapi stok menipis.
- **Habis:** Produk tidak dapat dipesan.

Ketentuan:
- Produk yang habis tetap dapat ditampilkan, tetapi tombol pemesanan dinonaktifkan.
- Produk yang tidak aktif tidak ditampilkan pada katalog pelanggan.
- Pelanggan dapat memfilter produk berdasarkan kategori.

### C. Shopping Cart

Pelanggan dapat menambahkan beberapa produk ke keranjang.

Fitur:
- Menambahkan produk.
- Mengubah kuantitas produk.
- Menghapus produk.
- Melihat subtotal setiap produk.
- Melihat total harga pesanan.
- Melihat jumlah keseluruhan item.

Ketentuan:
- Kuantitas tidak boleh melebihi stok tersedia.
- Produk dengan stok habis tidak dapat ditambahkan.
- Harga dihitung berdasarkan harga terbaru dari backend.
- Keranjang dapat disimpan sementara di browser menggunakan `localStorage`.

### D. Checkout

Checkout dibuat sesederhana mungkin tanpa membutuhkan akun pelanggan.

**Informasi yang wajib diisi:**
- Nama pemesan.

**Informasi pesanan:**
- Daftar produk.
- Kuantitas setiap produk.
- Total harga.

Alur checkout:

1. Pelanggan membuka keranjang.
2. Pelanggan memeriksa daftar pesanan.
3. Pelanggan memasukkan nama.
4. Pelanggan menekan tombol Buat Pesanan.
5. Backend melakukan validasi ulang terhadap harga dan stok.
6. Sistem menyimpan pesanan.
7. Sistem mengurangi stok sesuai jumlah pesanan.
8. Sistem mengirimkan notifikasi ke Telegram.
9. Pelanggan mendapatkan halaman konfirmasi pesanan.

Tidak ada kewajiban untuk:
- Membuat akun.
- Login.
- Memasukkan email.
- Memasukkan nomor telepon.

### E. Order Confirmation

Setelah pesanan berhasil dibuat, pelanggan diarahkan ke halaman konfirmasi.

Informasi yang ditampilkan:
- Nomor pesanan.
- Nama pemesan.
- Tanggal dan waktu pemesanan.
- Daftar produk.
- Jumlah setiap produk.
- Total harga.
- Status pesanan.

Status awal: **Pending / Menunggu Konfirmasi**.

Pelanggan dapat menggunakan nomor pesanan sebagai referensi ketika berkomunikasi dengan pihak warung.

---

## 4.2 Admin CMS

CMS merupakan dashboard khusus untuk mengelola operasional Warung TOC.

CMS wajib menggunakan autentikasi admin.

### A. Dashboard

Menampilkan ringkasan operasional warung.

Informasi:
- Total pesanan hari ini.
- Total pesanan keseluruhan.
- Pesanan menunggu konfirmasi.
- Pesanan sedang diproses.
- Pesanan selesai.
- Jumlah produk aktif.
- Jumlah produk habis.
- Produk dengan stok menipis.

Dashboard juga menyediakan ringkasan pesanan terbaru.

### B. Product Management

Admin dapat melakukan CRUD terhadap produk.

Fitur:
- Menambahkan produk.
- Mengubah informasi produk.
- Menghapus atau mengarsipkan produk.
- Mengunggah foto produk.
- Mengatur nama produk.
- Mengatur deskripsi.
- Mengatur kategori.
- Mengatur harga.
- Mengatur stok.
- Mengaktifkan atau menonaktifkan produk.

Data produk:

| Field | Deskripsi |
|---|---|
| ID | Identitas produk |
| Name | Nama produk |
| Description | Deskripsi |
| Image | Foto produk |
| Category | Kategori produk |
| Price | Harga produk |
| Stock | Jumlah stok |
| Is Active | Status aktif |
| Created At | Tanggal dibuat |
| Updated At | Tanggal diperbarui |

### C. Stock Management

Fitur pengelolaan stok menjadi salah satu fungsi utama CMS.

Admin dapat:
- Menambahkan stok.
- Mengurangi stok.
- Mengatur ulang jumlah stok.
- Melihat stok setiap produk.
- Melihat riwayat perubahan stok.
- Melihat produk yang hampir habis.
- Mengatur batas minimum stok.

Contoh:

| Produk | Stok | Status |
|---|---:|---|
| Nasi Goreng | 20 | Tersedia |
| Mie Goreng | 5 | Stok Terbatas |
| Es Teh | 0 | Habis |
| Kopi Susu | 12 | Tersedia |

Ketentuan:
- Stok tidak boleh bernilai negatif.
- Stok otomatis berkurang ketika pesanan berhasil dibuat.
- Perubahan stok manual harus tercatat.
- Produk dengan stok nol otomatis ditandai habis.
- Admin dapat mengatur batas stok minimum untuk setiap produk.

### D. Order Management

Admin dapat melihat dan mengelola seluruh pesanan pelanggan.

Informasi pesanan:
- Nomor pesanan.
- Nama pelanggan.
- Tanggal pemesanan.
- Daftar produk.
- Kuantitas.
- Total harga.
- Status pesanan.

Fitur:
- Melihat seluruh pesanan.
- Melihat detail pesanan.
- Mencari pesanan berdasarkan nomor atau nama.
- Memfilter berdasarkan tanggal.
- Memfilter berdasarkan status.
- Mengubah status pesanan.

Status pesanan:

1. `pending` — Pesanan baru diterima.
2. `confirmed` — Pesanan telah dikonfirmasi.
3. `processing` — Pesanan sedang dibuat.
4. `completed` — Pesanan selesai.
5. `cancelled` — Pesanan dibatalkan.

Ketentuan pembatalan:
- Pesanan yang dibatalkan harus mengembalikan stok.
- Pengembalian stok hanya dilakukan satu kali.
- Pesanan yang sudah selesai tidak dapat dibatalkan melalui alur normal.
- Setiap perubahan status harus tercatat.

### E. Category Management

Admin dapat mengelola kategori produk.

Fitur:
- Membuat kategori.
- Mengubah kategori.
- Menghapus kategori.
- Mengatur nama kategori.
- Mengatur urutan kategori.
- Mengaktifkan atau menonaktifkan kategori.

### F. Admin Authentication

CMS hanya dapat diakses oleh admin yang memiliki akun.

Fitur:
- Login admin.
- Logout.
- Proteksi halaman CMS.
- Validasi token autentikasi.
- Pengelolaan sesi admin.

Tidak tersedia registrasi admin secara publik.

---

## 5. Telegram Bot Integration

### 5.1 Tujuan

Telegram Bot digunakan sebagai sistem notifikasi agar admin dapat langsung mengetahui ketika pelanggan melakukan pemesanan.

### 5.2 Format Notifikasi

Setiap pesanan baru akan mengirimkan pesan dengan format berikut:

```text
PESANAN BARU — WARUNG TOC

Nomor Pesanan: #TOC-20261210-001
Nama: Bintang
Waktu: 19:30 WIB

Daftar Pesanan:
- Nasi Goreng x2 — Rp30.000
- Es Teh x2 — Rp10.000
- Kopi Susu x1 — Rp12.000

Total: Rp52.000
Status: Pending

Pesanan baru telah masuk ke sistem Warung TOC.
```

### 5.3 Telegram Bot Commands

Bot dapat menyediakan beberapa perintah:

- `/start` — Memulai bot.
- `/orders` — Melihat informasi pesanan terbaru.
- `/pending` — Melihat jumlah pesanan yang belum dikonfirmasi.
- `/help` — Menampilkan bantuan.

Perintah yang membaca atau mengubah data pesanan harus memverifikasi bahwa pengirim merupakan admin yang diizinkan.

### 5.4 Notification Events

Notifikasi dapat dikirim ketika:
- Pesanan baru dibuat.
- Pesanan dibatalkan.
- Stok produk mencapai batas minimum.

### 5.5 Configuration

Konfigurasi Telegram disimpan pada environment variables backend.

```env
TELEGRAM_BOT_TOKEN=your_bot_token
TELEGRAM_CHAT_ID=your_chat_id
```

Ketentuan keamanan:
- Bot Token tidak boleh disimpan di frontend.
- Chat ID harus dibatasi pada grup atau akun admin yang diizinkan.
- Pesan Telegram dikirim melalui backend.
- Kegagalan pengiriman Telegram tidak boleh menghapus atau membatalkan pesanan yang sudah tersimpan.
- Sistem harus mencatat status pengiriman notifikasi agar kegagalan dapat dicoba kembali.

---

## 6. Database Design

Database menggunakan MongoDB.

### 6.1 Collection: `admins`

```json
{
  "_id": "ObjectId",
  "username": "admin",
  "password": "hashed_password",
  "role": "admin",
  "createdAt": "Date"
}
```

### 6.2 Collection: `categories`

```json
{
  "_id": "ObjectId",
  "name": "Makanan",
  "description": "Kategori makanan",
  "isActive": true,
  "sortOrder": 1,
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

### 6.3 Collection: `products`

```json
{
  "_id": "ObjectId",
  "name": "Nasi Goreng",
  "description": "Nasi goreng spesial",
  "image": "image_url",
  "categoryId": "ObjectId",
  "price": 15000,
  "stock": 20,
  "lowStockThreshold": 5,
  "isActive": true,
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

### 6.4 Collection: `orders`

```json
{
  "_id": "ObjectId",
  "orderNumber": "TOC-20261210-001",
  "customerName": "Bintang",
  "items": [
    {
      "productId": "ObjectId",
      "productName": "Nasi Goreng",
      "price": 15000,
      "quantity": 2,
      "subtotal": 30000
    }
  ],
  "totalPrice": 30000,
  "status": "pending",
  "notificationStatus": "sent",
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

Nama produk dan harga disimpan sebagai snapshot agar riwayat transaksi tidak berubah ketika admin mengubah data produk.

### 6.5 Collection: `stock_logs`

```json
{
  "_id": "ObjectId",
  "productId": "ObjectId",
  "type": "OUT",
  "quantity": 2,
  "previousStock": 20,
  "currentStock": 18,
  "reason": "Order",
  "referenceId": "ObjectId",
  "createdAt": "Date"
}
```

### 6.6 Collection: `notification_logs`

```json
{
  "_id": "ObjectId",
  "orderId": "ObjectId",
  "channel": "telegram",
  "status": "sent",
  "attempts": 1,
  "lastError": null,
  "sentAt": "Date",
  "createdAt": "Date"
}
```

---

## 7. API Requirements

### 7.1 Public API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/products` | Mengambil daftar produk |
| GET | `/api/products/:id` | Detail produk |
| GET | `/api/categories` | Daftar kategori |
| POST | `/api/orders` | Membuat pesanan |
| GET | `/api/orders/:orderNumber` | Melihat status pesanan |

### 7.2 Admin Authentication API

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/admin/auth/login` | Login admin |
| POST | `/api/admin/auth/logout` | Logout admin |
| GET | `/api/admin/auth/me` | Informasi admin |

### 7.3 Admin Product API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/admin/products` | Daftar produk |
| POST | `/api/admin/products` | Tambah produk |
| GET | `/api/admin/products/:id` | Detail produk |
| PUT | `/api/admin/products/:id` | Update produk |
| DELETE | `/api/admin/products/:id` | Hapus/arsipkan produk |

### 7.4 Admin Stock API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/admin/stock` | Daftar stok |
| POST | `/api/admin/stock/adjust` | Penyesuaian stok |
| GET | `/api/admin/stock/logs` | Riwayat stok |

### 7.5 Admin Order API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/admin/orders` | Daftar pesanan |
| GET | `/api/admin/orders/:id` | Detail pesanan |
| PATCH | `/api/admin/orders/:id/status` | Mengubah status |

### 7.6 Admin Category API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/admin/categories` | Daftar kategori |
| POST | `/api/admin/categories` | Tambah kategori |
| PUT | `/api/admin/categories/:id` | Update kategori |
| DELETE | `/api/admin/categories/:id` | Hapus kategori |

---

## 8. Business Rules

1. Pelanggan tidak membutuhkan akun untuk melakukan pemesanan.
2. Nama pelanggan wajib diisi.
3. Pesanan hanya dapat dibuat jika seluruh produk memiliki stok yang cukup.
4. Harga pesanan harus divalidasi oleh backend.
5. Pelanggan tidak dapat memanipulasi harga melalui frontend.
6. Stok hanya dikurangi setelah transaksi pesanan berhasil.
7. Stok tidak boleh negatif.
8. Pembatalan pesanan harus mengembalikan stok satu kali.
9. Admin wajib login untuk mengakses CMS.
10. Produk tidak aktif tidak dapat dipesan.
11. Pesanan yang sudah tersimpan tetap valid meskipun notifikasi Telegram gagal dikirim.
12. Seluruh perubahan stok harus memiliki catatan riwayat.
13. Sistem harus mencegah dua pesanan bersamaan menggunakan stok yang sama melebihi stok tersedia.

### 8.1 Stock Concurrency

Backend wajib menggunakan transaksi database MongoDB atau mekanisme atomic stock update untuk mencegah overselling.

Apabila dua pelanggan memesan produk yang sama secara bersamaan, sistem hanya boleh menerima pesanan yang stoknya masih mencukupi.

Jika menggunakan transaksi multi-dokumen MongoDB, deployment database harus mendukung replica set.

---

## 9. UI/UX Requirements

### 9.1 Customer Interface

Halaman pelanggan terdiri dari:

1. Landing Page
2. Product Catalog
3. Product Detail
4. Shopping Cart
5. Checkout
6. Order Confirmation
7. Order Status

Prioritas desain:
- Proses pemesanan sesingkat mungkin.
- Navigasi mudah dipahami.
- Informasi harga terlihat jelas.
- Status stok mudah dikenali.
- Mobile-first responsive design.
- Tidak membutuhkan registrasi.

### 9.2 Admin Interface

Halaman CMS terdiri dari:

1. Login
2. Dashboard
3. Product Management
4. Category Management
5. Stock Management
6. Order Management
7. Stock History
8. Settings

Prioritas desain:
- Informasi operasional mudah ditemukan.
- Tabel data mudah dibaca.
- Pengelolaan stok dapat dilakukan dengan cepat.
- Status pesanan mudah dikenali.
- Form tambah dan edit produk sederhana.

---

## 10. Design System & Style Rules

### 10.1 Design Philosophy

Desain Warung TOC harus memiliki karakter visual yang terasa seperti identitas warung yang nyata, bukan template aplikasi SaaS generik.

Gunakan pendekatan:

**Functional, Editorial, Warm, and Authentic.**

Desain harus mengutamakan kejelasan informasi produk, harga, stok, dan proses pemesanan.

Hindari desain yang terlalu dekoratif atau berusaha terlihat modern melalui penggunaan elemen visual yang tidak memiliki fungsi.

### 10.2 Anti AI-Slop Rules

#### A. Hindari Generic SaaS Design

Jangan menggunakan:
- Gradient ungu-biru sebagai identitas utama.
- Glassmorphism berlebihan.
- Floating cards tanpa alasan fungsional.
- Layout dashboard yang seluruhnya berbentuk kartu.
- Border radius besar pada seluruh komponen.
- Ilustrasi abstrak generik.
- Dekorasi geometris yang tidak memiliki fungsi.
- Typography yang terlalu dekoratif.

#### B. Typography

Gunakan maksimal dua keluarga font.

Rekomendasi:
- Heading: Plus Jakarta Sans atau Manrope.
- Body: Inter atau DM Sans.

Aturan:
- Heading harus memiliki hierarki yang jelas.
- Harga harus mudah dibaca.
- Jangan menggunakan terlalu banyak variasi font weight.
- Hindari penggunaan font display berlebihan.

#### C. Color Palette

Gunakan palet warna yang terinspirasi dari identitas warung makanan.

| Token | Color | Usage |
|---|---|---|
| Primary | `#8B3A2B` | Identitas utama |
| Secondary | `#E7B85B` | Aksen |
| Background | `#F7F4ED` | Background |
| Surface | `#FFFFFF` | Card dan panel |
| Text | `#29251F` | Teks utama |
| Muted | `#817B72` | Teks sekunder |
| Success | `#39734A` | Stok tersedia |
| Danger | `#B64036` | Stok habis |

Warna harus digunakan secara konsisten dan tidak perlu semuanya muncul dalam satu komponen.

#### D. Layout

**Customer:**
- Header sederhana.
- Hero section tidak terlalu tinggi.
- Katalog menjadi fokus utama.
- Gunakan grid produk yang responsif.
- Harga diletakkan dekat dengan nama produk.
- Tombol tambah ke keranjang harus mudah dijangkau.
- Keranjang mudah ditemukan di perangkat mobile.

**CMS:**
- Sidebar navigasi sederhana.
- Area konten utama luas.
- Gunakan tabel untuk data produk dan pesanan.
- Gunakan modal hanya untuk tindakan yang membutuhkan konfirmasi.
- Hindari dashboard yang dipenuhi widget dekoratif.

#### E. Product Card

Product card harus menampilkan:
- Foto produk.
- Nama produk.
- Deskripsi singkat.
- Harga.
- Status stok.
- Tombol tambah ke keranjang.

Foto produk harus menjadi elemen visual utama.

Jangan menggunakan placeholder ilustrasi generik ketika foto produk belum tersedia. Gunakan placeholder sederhana yang konsisten.

#### F. Interaction

- Animasi hanya digunakan untuk memberikan feedback.
- Transisi harus singkat.
- Hindari animasi berlebihan.
- Tombol harus memiliki hover, active, dan disabled state.
- Berikan feedback ketika produk berhasil ditambahkan.
- Berikan pesan error yang spesifik ketika stok tidak mencukupi.

#### G. Responsive Design

Prioritas pengembangan:
1. Mobile.
2. Tablet.
3. Desktop.

Pastikan katalog, keranjang, dan checkout nyaman digunakan melalui smartphone.

---

## 11. Security Requirements

1. Password admin harus menggunakan hashing bcrypt atau Argon2.
2. Endpoint CMS wajib dilindungi autentikasi dan otorisasi.
3. Validasi seluruh input dilakukan di backend.
4. Terapkan rate limiting pada endpoint pemesanan.
5. Terapkan sanitasi input untuk mencegah injection.
6. Telegram Bot Token hanya disimpan pada environment variables.
7. Jangan mengekspos informasi internal database kepada pelanggan.
8. Gunakan HTTPS pada deployment production.
9. Batasi akses endpoint perubahan stok hanya untuk admin.
10. Gunakan validasi atomic terhadap perubahan stok.
11. Endpoint status pesanan publik sebaiknya hanya menampilkan informasi yang diperlukan dan tidak mengekspos data internal.

---

## 12. Non-Functional Requirements

| Requirement | Description |
|---|---|
| Performance | Halaman utama harus dimuat dengan cepat |
| Availability | Sistem dapat diakses selama operasional warung |
| Scalability | Struktur backend memungkinkan penambahan fitur |
| Security | Data admin dan transaksi terlindungi |
| Usability | Checkout dapat dilakukan tanpa registrasi |
| Responsiveness | Mendukung smartphone, tablet, dan desktop |
| Reliability | Pesanan tetap tersimpan ketika Telegram mengalami gangguan |

---

## 13. MVP Scope

Fokus versi pertama adalah menyediakan fitur inti yang sudah dapat digunakan untuk operasional warung.

### Customer
- [ ] Landing page.
- [ ] Katalog produk.
- [ ] Kategori produk.
- [ ] Informasi harga.
- [ ] Informasi stok.
- [ ] Shopping cart.
- [ ] Checkout tanpa login.
- [ ] Input nama pelanggan.
- [ ] Order confirmation.

### Admin CMS
- [ ] Admin login.
- [ ] Dashboard.
- [ ] CRUD produk.
- [ ] CRUD kategori.
- [ ] Pengelolaan stok.
- [ ] Riwayat perubahan stok.
- [ ] Manajemen pesanan.
- [ ] Perubahan status pesanan.

### Telegram
- [ ] Telegram Bot integration.
- [ ] Notifikasi pesanan baru.
- [ ] Notifikasi pembatalan.
- [ ] Notifikasi stok menipis.
- [ ] Logging status notifikasi.

---

## 14. Future Development

Fitur yang dapat dikembangkan pada versi berikutnya:

1. Integrasi QRIS.
2. Upload bukti pembayaran.
3. Dashboard laporan penjualan.
4. Export laporan ke Excel.
5. Integrasi printer struk.
6. Jam operasional dan penutupan pemesanan otomatis.
7. Pengelolaan beberapa cabang.
8. Riwayat pesanan pelanggan melalui nomor pesanan.
9. Telegram Bot untuk mengubah status pesanan dengan kontrol admin.
10. Integrasi WhatsApp Notification.

---

## 15. Acceptance Criteria

Aplikasi dinyatakan memenuhi kebutuhan MVP apabila:

### Customer
- Pelanggan dapat membuka web tanpa login.
- Pelanggan dapat melihat produk dan harga.
- Pelanggan dapat menambahkan produk ke keranjang.
- Pelanggan dapat mengubah kuantitas.
- Pelanggan dapat melakukan checkout hanya dengan memasukkan nama.
- Sistem menolak pesanan jika stok tidak mencukupi.
- Sistem menghasilkan nomor pesanan setelah transaksi berhasil.

### Admin
- Admin dapat login ke CMS.
- Admin dapat menambahkan dan mengubah produk.
- Admin dapat mengatur stok.
- Admin dapat melihat seluruh pesanan.
- Admin dapat mengubah status pesanan.
- Sistem mencatat perubahan stok.
- Stok dikembalikan ketika pesanan dibatalkan.

### Telegram
- Pesanan baru otomatis dikirim ke Telegram.
- Informasi Telegram mencakup nama pelanggan, nomor pesanan, daftar produk, kuantitas, dan total harga.
- Kegagalan Telegram tidak menyebabkan pesanan hilang.
- Notifikasi dapat dikirim ulang ketika terjadi kegagalan.

---

## 16. Implementation Notes

1. Simpan pesanan ke MongoDB sebelum mengirim notifikasi Telegram.
2. Gunakan mekanisme atomic update atau transaksi database untuk mengurangi stok secara aman.
3. Terapkan idempotency pada proses checkout agar pengiriman ulang request tidak membuat pesanan ganda.
4. Catat setiap perubahan stok dan status pesanan.
5. Gunakan antrean atau mekanisme retry untuk notifikasi Telegram yang gagal.
6. Jangan menganggap notifikasi Telegram sebagai bukti bahwa pesanan sudah diterima pelanggan; halaman konfirmasi tetap menjadi sumber informasi bagi pelanggan.

---

**Product:** Warung TOC  
**Version:** 1.0  
**Status:** Ready for Development Planning
