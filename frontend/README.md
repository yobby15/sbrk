# SBRK — Frontend

**Vercel:** [Buka aplikasi (frontend)](https://sbrk-frontend.vercel.app/) ·
[Cek status API (backend)](https://sbrk-backend.vercel.app/api/health)

Antarmuka web desktop dan mobile untuk mahasiswa dan admin. Dibangun dengan
React, TypeScript, Vite, dan Tailwind CSS v4, terhubung ke [REST API SBRK](../backend/README.md).

[Panduan proyek](../README.md) · [Akun uji](#akun-uji) · [Deploy di Vercel](#deploy-di-vercel) ·
[Pemecahan masalah](#pemecahan-masalah)

## Konfigurasi API

Frontend hanya membaca **`VITE_API_URL`**. Nilainya adalah alamat backend
hingga `/api`, tanpa `/health` atau `/auth/login`.

| Backend tujuan | Nilai `VITE_API_URL` |
|---|---|
| Lokal (bawaan) | `http://localhost:4000/api` |
| Vercel SBRK | `https://sbrk-backend.vercel.app/api` |

Vite memasukkan nilai `VITE_*` ke JavaScript yang dapat dibaca browser.
Simpan `DATABASE_URL`, `JWT_SECRET`, dan kredensial Supabase di backend saja.

## Menjalankan secara lokal

Gunakan Node.js 24 LTS dan npm. Jalankan perintah berikut dari direktori
utama repositori di dua terminal:

```bash
# Terminal 1
cd backend
npm ci
npm run dev:dummy   # tanpa database; untuk database asli: npm run dev

# Terminal 2
cd frontend
npm ci
npm run dev         # http://localhost:5173
```

Buka [http://localhost:5173](http://localhost:5173). Untuk memakai backend
Vercel dari komputer lokal, lewati terminal 1 dan isi `frontend/.env` berdasarkan
[`.env.example`](.env.example) sebelum menjalankan Vite:

```dotenv
VITE_API_URL=https://sbrk-backend.vercel.app/api
```

Jalankan ulang `npm run dev` setelah mengubah `.env`. Pastikan `http://localhost:5173`
ada di `FRONTEND_URL` backend tujuan. Perubahan data melalui API produksi
tersimpan di database produksi.

## Akun uji

Mode dummy menggunakan akun berikut jika `SEED_*` di `backend/.env` tidak diubah:

| Peran | Username | Password |
|---|---|---|
| Admin | `admin_tu` | `Admin#12345` |
| Mahasiswa | `sairi_mhs` | `Mahasiswa#12345` |
| Mahasiswa | `husaini_mhs` | `Mahasiswa#12345` |

Login menerima username atau NIM 11 digit. Data dan sesi dummy hilang saat
backend dimulai ulang. Di Vercel, akun di atas hanya bisa dipakai jika sudah
terdaftar di database dengan username dan password yang sama.

## Fitur

- **Kelola Mahasiswa** (admin): cari nama, NIM atau username, tambah akun, ubah nama, NIM
  atau password, serta hapus akun. Kosongkan password saat mengedit untuk mempertahankannya.
  Perubahan NIM atau password membuat mahasiswa perlu login kembali.
- **Kelola Ruangan** (admin): cari, tambah, edit, aktifkan, nonaktifkan atau hapus ruangan.
  Akun mahasiswa dan ruangan dengan riwayat pemesanan tidak dapat dihapus.
- **Kelola Pemesanan** (admin): lihat pemesan, ruang, waktu, keperluan, dan status.
  Cari nama, NIM, username, ruang, atau kode pemesanan dan filter menurut status
  serta rentang tanggal. Pilih **Batalkan pemesanan** lalu **Ya, batalkan** untuk
  membuka kembali slot sebelum jam mulai.
  Untuk pesanan selesai atau dibatalkan, pilih **Hapus pemesanan** lalu
  **Hapus permanen** untuk menghapusnya dari daftar admin dan riwayat mahasiswa.
  Penanda pesanan baru diperiksa setiap 30 detik saat tab aktif. ID terbaru
  disimpan per admin di browser saat halaman pertama tanpa filter ditampilkan.
- **Katalog ruang**: buka **Detail & jadwal** untuk melihat slot terisi per tanggal.
  Cari ruang berdasarkan tanggal, jam (WIB), kode/nama/gedung, kapasitas minimum dan
  fasilitas. Pesanan harus dimulai di masa depan, maksimal 2 jam, dengan keperluan 5–255 karakter.
- **Riwayat**: filter berdasarkan status dan rentang tanggal, buka detail pemesanan
  atau batalkan pemesanan aktif sebelum jam mulai.

## Deploy di Vercel

### 1. Buat proyek frontend

Di [Vercel](https://vercel.com/new), impor repositori SBRK sebagai proyek baru
untuk frontend. Gunakan repositori yang sama dengan proyek `sbrk-backend`.

| Pengaturan | Nilai |
|---|---|
| Project Name | `sbrk-frontend` |
| Production Branch | `main` |
| Root Directory | `frontend` |
| Framework Preset | `Vite` |
| Node.js Version | `24.x` |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | `dist` |

### 2. Atur alamat API di proyek frontend

Di **Environment Variables**, pilih **Production** dan tambahkan:

| Key | Value |
|---|---|
| `VITE_API_URL` | `https://sbrk-backend.vercel.app/api` |

Klik **Deploy**. Setelah status **Ready**, salin domain produksi dari
**Settings → Domains**. Jika mengubah `VITE_API_URL` setelah deploy, pilih
**Deployments → Redeploy** di proyek frontend agar Vite membuat build baru.

### 3. Izinkan domain frontend di proyek backend

Buka **sbrk-backend → Settings → Environment Variables**. Edit `FRONTEND_URL`
untuk **Production**. Contoh untuk mengizinkan frontend lokal dan online:

```dotenv
FRONTEND_URL=http://localhost:5173,https://sbrk-frontend.vercel.app
```

Jika domain produksi berbeda, gunakan origin yang disalin pada langkah 2.
Pertahankan origin lain yang masih dipakai dan pisahkan dengan
koma. Setiap origin mencakup protokol dan domain, tanpa `/api` atau `/` di akhir.
Simpan, lalu pilih **Deployments → Redeploy** di proyek **backend**.

Untuk **Preview**, atur `VITE_API_URL` juga pada lingkungan Preview frontend.
Tambahkan origin preview yang dipakai ke `FRONTEND_URL` backend tujuan.
Backend mencocokkan setiap origin secara persis.

### 4. Verifikasi

1. Buka [API health](https://sbrk-backend.vercel.app/api/health). Respons
   yang diharapkan adalah `{"status":"ok"}`.
2. Buka domain frontend, login, dan periksa daftar ruangan. Untuk akun admin,
   buka juga **Kelola Mahasiswa** dan **Kelola Pemesanan**.
3. Di browser, buka **DevTools → Network**. Pastikan permintaan memakai
   domain backend dan awalan `/api` tepat satu kali.

## Pemecahan masalah

| Gejala | Solusi |
|---|---|
| Frontend online memanggil `localhost:4000` | Isi `VITE_API_URL` pada lingkungan yang sesuai, lalu redeploy frontend. |
| Browser menolak akses karena CORS | Cocokkan origin di bilah alamat dengan `FRONTEND_URL`, termasuk `https://` dan port jika ada. Redeploy backend. |
| `Endpoint tidak ditemukan` (`404`) | Periksa awalan `/api` dan commit produksi backend. Menu admin memerlukan `/api/mahasiswa` dan `/api/admin/pemesanan`. |
| Endpoint admin mengembalikan `401` saat dibuka langsung | Endpoint memerlukan token. Login lewat aplikasi dengan akun admin. |

## Build

Jalankan dari `frontend/`:

```bash
npm run build
```

Hasil build tersedia di `dist/`.
