# SBRK — Sistem Booking Ruang Kelas Mandiri

**Vercel:** [Buka aplikasi (frontend)](https://sbrk-frontend.vercel.app/) ·
[Cek status API (backend)](https://sbrk-backend.vercel.app/api/health)

SBRK adalah aplikasi web responsif untuk mencari ruang kelas dan memesan jadwal
dalam WIB (`Asia/Jakarta`). Mahasiswa dan admin masuk melalui halaman yang sama.

| Pengguna | Fitur |
|---|---|
| Mahasiswa | Cari ruang kosong, lihat jadwal, pesan ruang, cek riwayat pribadi, dan batalkan pesanan sebelum jam mulai. |
| Admin | Kelola ruangan dan akun mahasiswa, pantau pesanan baru, batalkan pesanan sebelum mulai, serta hapus riwayat yang sudah selesai atau dibatalkan. |

Frontend React, TypeScript, dan Tailwind CSS memanggil REST API Express.
Backend menangani autentikasi JWT, hak akses, kuota, dan bentrok jadwal.
Data produksi disimpan di PostgreSQL melalui Supabase.

- [Panduan frontend](frontend/README.md) — akun uji, fitur, build, dan deploy Vite.
- [Panduan backend](backend/README.md) — konfigurasi Supabase, migrasi, API, dan deploy Express.

## Akun uji

| Peran | Username | Password |
|---|---|---|
| Admin | `admin_tu` | `Admin#12345` |
| Mahasiswa | `sairi_mhs` | `Mahasiswa#12345` |
| Mahasiswa | `husaini_mhs` | `Mahasiswa#12345` |

Ini adalah akun bawaan mode dummy. Di [aplikasi Vercel](https://sbrk-frontend.vercel.app/),
akun tersebut hanya bisa dipakai jika sudah dibuat di database dengan username
dan password yang sama.

## Coba di komputer lokal

Gunakan Node.js 24 LTS dan npm. Buka dua terminal dari direktori utama
repositori. Mode dummy bisa langsung digunakan tanpa `.env` atau database.

**Terminal 1 — backend**

```bash
cd backend
npm ci
npm run dev:dummy
```

**Terminal 2 — frontend**

```bash
cd frontend
npm ci
npm run dev
```

Buka [http://localhost:5173](http://localhost:5173) dan masuk dengan
[akun uji](#akun-uji). Data dan sesi dummy hilang saat backend
dimulai ulang. Status API tersedia di [localhost:4000/api/health](http://localhost:4000/api/health).

Untuk memakai Supabase, ikuti [konfigurasi backend](backend/README.md#konfigurasi).
Jika tabel sudah tersedia, jalankan `npm run db:check` lalu `npm run dev`
di `backend/` sebagai pengganti `npm run dev:dummy`.

## Deploy di Vercel

Gunakan **dua proyek Vercel dari repositori Git yang sama**, masing-masing
dengan branch produksi `main`. Jika `sbrk-backend` sudah aktif, cukup impor
repositori sekali lagi untuk frontend.

| Proyek | Root Directory | Framework Preset | Build Command | Output Directory |
|---|---|---|---|---|
| [Frontend](frontend/README.md#deploy-di-vercel) | `frontend` | Vite | `npm run build` | `dist` |
| [Backend](backend/README.md#deploy-di-vercel) | `backend` | Express | Bawaan Vercel | Bawaan Vercel |

1. Di proyek **frontend**, tambahkan `VITE_API_URL=https://sbrk-backend.vercel.app/api`
   untuk **Production**. Klik **Deploy**, lalu salin domain produksi frontend.
2. Di proyek **backend**, buka **Settings → Environment Variables**. Tambahkan
   origin frontend ke `FRONTEND_URL` untuk **Production** agar browser diizinkan
   mengakses API. Contoh: `http://localhost:5173,https://sbrk-frontend.vercel.app`.
   Jika memakai domain lain, sesuaikan alamat frontend tanpa path atau `/` di akhir.
3. **Redeploy backend** setelah mengubah `FRONTEND_URL`. Cek
   [status API produksi](https://sbrk-backend.vercel.app/api/health), lalu
   login dari frontend dan buka katalog untuk memeriksa akses ke database.

`DATABASE_URL`, `JWT_SECRET`, dan pengaturan koneksi Supabase hanya disimpan
di proyek backend. Lihat [daftar variabel produksi](backend/README.md#2-atur-variabel-lingkungan).

### Kapan aplikasi diperbarui?

Dengan [integrasi Git Vercel](https://vercel.com/docs/git) aktif, push atau
merge pull request ke `main` **di GitHub** memicu deployment produksi.
Commit atau merge lokal baru dikirim saat `git push origin main`. Branch lain
biasanya menghasilkan deployment **Preview**.

Cek **Deployments** di proyek terkait: cocokkan commit dengan GitHub dan
pastikan statusnya **Ready**. Perubahan variabel lingkungan berlaku pada
deployment berikutnya. Untuk menerapkannya segera, pilih **Redeploy** pada
proyek yang diubah. Migrasi database dijalankan terpisah dari deployment.

## Pengujian

Dari direktori utama, setelah dependensi kedua proyek terpasang:

```bash
npm --prefix backend test
npm --prefix frontend run build
```

Tes backend memakai data dummy. Build frontend memeriksa TypeScript dan
menghasilkan berkas statis di `frontend/dist/`.
