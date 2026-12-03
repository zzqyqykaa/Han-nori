# 🍙 Han-nori (ハンノリ) - Aplikasi Digital UMKM Kuliner Jepang
### Asesmen Akhir Semester / Uji Level Kompetensi RPL - SMK Taruna Bhakti
**Tahun Pelajaran:** 2026/2027  
**Kompetensi Keahlian:** Rekayasa Perangkat Lunak (RPL)  
**Tingkat Level:** Medium  
**Waktu Pelaksanaan:** 8 Jam  

---

## 📋 Ringkasan Proyek

**Han-nori** adalah aplikasi digital terintegrasi untuk Usaha Mikro, Kecil, dan Menengah (UMKM) kuliner makanan Jepang (Ramen, Sushi, Bento, Takoyaki, dan Ocha). Sistem ini dibangun untuk mempermudah operasional kasir/admin UMKM dalam mengelola menu dan pesanan, serta memberikan pengalaman pemesanan yang cepat dan praktis bagi pelanggan.

Sistem terdiri dari:
1. **Database:** MySQL (`hannori_db`) dengan relasi Primary Key - Foreign Key lengkap, normalisasi data, integritas referensial, dan hashing password Bcrypt.
2. **Backend:** Node.js & Express.js REST API dengan autentikasi JWT, otorisasi Role-Based Access Control (RBAC), middleware upload gambar (Multer), dan Database Transaction.
3. **Frontend Mobile:** Flutter dengan arsitektur Provider, visual aesthetic khas Jepang (Crimson Red & Warm Amber), manajemen sesi, penanganan error responsif, serta pemisahan hak akses tampilan berdasarkan role.

---

## 🗄️ 1. Struktur Database & Query SQL

File SQL lengkap berada di: [`database/hannori_db.sql`](file:///c:/SMKprojects/PROJECTASESMEN/Han-nori/database/hannori_db.sql)  
Dokumentasi ERD lengkap berada di: [`database/ERD_DOCUMENTATION.md`](file:///c:/SMKprojects/PROJECTASESMEN/Han-nori/database/ERD_DOCUMENTATION.md)

### Tabel yang Digunakan:
1. `roles` (Menyimpan hak akses: `admin` dan `pelanggan`)
2. `users` (Menyimpan data akun, relasi FK `role_id`, password hash Bcrypt)
3. `categories` (Kategori makanan Jepang: Ramen & Udon, Sushi, Bento, Takoyaki, Minuman)
4. `products` (Data menu masakan, harga, stok, foto terupload, status ketersediaan)
5. `orders` (Data transaksi pemesanan, nomor nota unik, total biaya, status pemesanan, metode bayar)
6. `order_items` (Rincian menu yang dipesan, harga satuan snapshot, kuantitas, subtotal)

### Cara Import Database ke MySQL:
Jalankan perintah berikut di terminal / Laragon / XAMPP:
```bash
mysql -u root -p < database/hannori_db.sql
```
*(Jika menggunakan Laragon default tanpa password, cukup jalankan `mysql -u root < database/hannori_db.sql`)*

---

## 👤 2. Akun Pengujian (Testing Accounts)

Aplikasi telah dilengkapi tombol **Quick-Fill** di layar Login Flutter untuk memudahkan penguji login tanpa perlu mengetik manual:

| Role | Email | Password | Wewenang & Fitur yang Dapat Diakses |
|---|---|---|---|
| **Admin UMKM** | `admin@hannori.com` | `admin123` | Dashboard metrik penjualan & stok menipis, Kelola Menu (Tambah + Upload foto, Edit, Hapus), Kelola Pesanan (Update status). |
| **Pelanggan** | `user@hannori.com` | `user123` | Beranda katalog menu, Pencarian & filter kategori, Tambah ke keranjang, Checkout pesanan, Riwayat pesanan saya. |

---

## 🚀 3. Cara Menjalankan Aplikasi

### A. Menjalankan Backend (Express.js)
1. Buka terminal pada folder `backend`:
   ```bash
   cd backend
   ```
2. Pastikan file `.env` sudah sesuai (default port: `5000`, host MySQL: `127.0.0.1`, user: `root`).
3. Jalankan server:
   ```bash
   node server.js
   ```
   *Server akan berjalan di `http://localhost:5000`*.

### B. Menjalankan Frontend (Flutter)
1. Buka terminal pada folder `frontend`:
   ```bash
   cd frontend
   ```
2. Pastikan dependencies telah terunduh:
   ```bash
   flutter pub get
   ```
3. Jalankan aplikasi pada perangkat yang diinginkan:
   - **Windows Desktop:**
     ```bash
     flutter run -d windows
     ```
   - **Google Chrome (Web):**
     ```bash
     flutter run -d chrome
     ```
   - **Android Emulator / HP Fisik:**
     ```bash
     flutter run -d <device-id>
     ```
     *(Catatan: Aplikasi otomatis mendeteksi IP `10.0.2.2:5000` untuk emulator Android dan `localhost:5000` untuk Windows Desktop/Web).*

---

## 📡 4. Dokumentasi Endpoint REST API

Semua response API menggunakan format JSON terstruktur:
```json
{
  "success": true,
  "message": "Pesan status",
  "data": { ... }
}
```

### Autentikasi (`/api/auth`)
| Method | Endpoint | Akses | Deskripsi |
|---|---|---|---|
| `POST` | `/api/auth/register` | Publik | Registrasi akun baru (password otomatis di-hash Bcrypt) |
| `POST` | `/api/auth/login` | Publik | Login dengan email & password, mengembalikan Token JWT |
| `GET` | `/api/auth/me` | Privat (Bearer) | Mengambil profil pengguna yang sedang login |
| `PUT` | `/api/auth/profile` | Privat (Bearer) | Memperbarui nama, telepon, dan alamat |

### Kategori Menu (`/api/categories`)
| Method | Endpoint | Akses | Deskripsi |
|---|---|---|---|
| `GET` | `/api/categories` | Publik | Mendapatkan seluruh kategori & jumlah menu aktif |
| `GET` | `/api/categories/:id` | Publik | Detail kategori dan daftar menu di dalamnya |
| `POST` | `/api/categories` | Admin Only | Menambahkan kategori baru |
| `PUT` | `/api/categories/:id` | Admin Only | Memperbarui nama/ikon kategori |
| `DELETE` | `/api/categories/:id` | Admin Only | Menghapus kategori (dilindungi relasi produk) |

### Menu Makanan Jepang (`/api/products`)
| Method | Endpoint | Akses | Deskripsi |
|---|---|---|---|
| `GET` | `/api/products` | Publik | Mengambil daftar menu (support filter `category_id`, search `search`, sort) |
| `GET` | `/api/products/:id` | Publik | Detail menu makanan beserta foto lengkap |
| `POST` | `/api/products` | Admin Only | Tambah menu baru dengan upload gambar (`multipart/form-data`) |
| `PUT` | `/api/products/:id` | Admin Only | Edit menu makanan & ganti gambar |
| `DELETE` | `/api/products/:id` | Admin Only | Hapus menu makanan secara permanen/arsip |

### Pesanan Transaksi (`/api/orders`)
| Method | Endpoint | Akses | Deskripsi |
|---|---|---|---|
| `POST` | `/api/orders` | Pelanggan | Checkout keranjang belanja (transaksi atomik, potong stok) |
| `GET` | `/api/orders/my-orders` | Pelanggan | Riwayat pesanan milik pengguna yang login |
| `GET` | `/api/orders` | Admin Only | Daftar seluruh pesanan dari semua pelanggan |
| `GET` | `/api/orders/:id` | Pelanggan/Admin | Detail nota rincian menu yang dipesan |
| `PUT` | `/api/orders/:id/status` | Admin Only | Mengubah status pesanan (`pending` -> `processing` -> `completed` -> `cancelled`) |

### Dashboard UMKM (`/api/dashboard`)
| Method | Endpoint | Akses | Deskripsi |
|---|---|---|---|
| `GET` | `/api/dashboard/stats` | Admin Only | Ringkasan metrik penjualan, total omzet, antrean, & alert stok menipis |

---

## 💡 5. Panduan Menjelaskan ke Penguji (Interview Cheat Sheet)

Jika penguji meminta penjelasan alur kerja dan arsitektur kode:

1. **Bagaimana mekanisme Autentikasi dan Keamanan?**
   - *"Password pengguna tidak disimpan sebagai teks biasa, melainkan di-hash menggunakan algoritma Bcrypt dengan salt 10 putaran pada `authController.js`.*
   - *Setelah verifikasi kredensial berhasil, server menerbitkan JSON Web Token (JWT) yang disimpan di `SharedPreferences` perangkat mobile.*
   - *Setiap endpoint privat dilindungi oleh middleware `authMiddleware.js` untuk memverifikasi keaslian token, dan `roleMiddleware.js` untuk memastikan hanya role yang berwenang (misal `admin`) yang dapat memodifikasi menu atau pesanan."*

2. **Bagaimana proses Upload File/Gambar?**
   - *"Upload file ditangani oleh pustaka Multer pada `uploadMiddleware.js`.*
   - *Sistem melakukan validasi terhadap format file (hanya `.jpg`, `.jpeg`, `.png`, `.webp`) dan membatasi ukuran maksimal 5 MB.*
   - *File disimpan pada direktori `/uploads/products/` dengan nama berkas unik berbasis timestamp dan nomor acak untuk mencegah tabrakan nama berkas (name collision).*
   - *Express menyajikan direktori tersebut secara statis agar aplikasi Flutter dapat menampilkan gambar melalui `Image.network`."*

3. **Bagaimana integritas Basis Data dan Transaksi Stok?**
   - *"Basis data MySQL dirancang dengan relasi Foreign Key yang ketat (misal `products.category_id` ke `categories.id`).*
   - *Pada saat pelanggan melakukan checkout di `orderController.js`, sistem menggunakan `connection.beginTransaction()` dan `SELECT ... FOR UPDATE` untuk mencegah race condition stok.*
   - *Stok otomatis dikurangi sejumlah pesanan. Apabila pesanan dibatalkan (`cancelled`), stok makanan otomatis dikembalikan ke etalase menu."*

---
**Dibuat untuk Uji Level Asesmen SMK Taruna Bhakti 2026/2027**
