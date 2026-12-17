# SBRK — Frontend

React, TypeScript, Vite, dan Tailwind CSS v4, terhubung ke REST API di folder `../backend`.

## Menjalankan (dua terminal)

```bash
# Terminal 1
cd backend
npm install
npm run dev:dummy   # tanpa database; untuk database asli: npm run dev

# Terminal 2
cd frontend
npm install
npm run dev         # http://localhost:5173
```

Alamat API bawaan `http://localhost:4000/api`. Untuk mengubahnya, salin `.env.example` menjadi `.env`.
Buka lewat `localhost`, bukan `127.0.0.1`, karena CORS backend hanya mengizinkan `FRONTEND_URL`.

## Akun uji

Tanpa `backend/.env`, mode dummy memuat akun berikut:

| Peran | Username | Password |
|---|---|---|
| Admin | `admin_tu` | `Admin#12345` |
| Mahasiswa | `sairi_mhs` | `Mahasiswa#12345` |
| Mahasiswa | `husaini_mhs` | `Mahasiswa#12345` |

Login menerima username atau NIM 11 digit. Data mode dummy hilang saat backend dimulai ulang, sehingga Anda perlu login lagi.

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

## Backend Vercel

Untuk memakai API di Vercel, salin `.env.example` menjadi `.env` lalu isi
`VITE_API_URL=https://sbrk-backend.vercel.app/api`, dan jalankan ulang `npm run dev`.
Gunakan versi backend yang menyertakan `/api/mahasiswa` dan `/api/admin/pemesanan`
untuk menu pengelolaan mahasiswa dan pemesanan.

## Build

```bash
npm run build
```
