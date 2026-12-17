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

Login menerima username atau NIM 11 digit. Hanya admin yang dapat mendaftarkan mahasiswa baru
(menu **Tambah Mahasiswa**). Data mode dummy hilang saat backend dimulai ulang, sehingga Anda perlu login lagi.

Untuk memakai API di Vercel, salin `.env.example` menjadi `.env` lalu isi
`VITE_API_URL=https://sbrk-backend.vercel.app/api`, dan jalankan ulang `npm run dev`.

## Build

```bash
npm run build
```
