# Backend SBRK

REST API Sistem Booking Ruang Kelas Mandiri (SBRK) — Node.js, Express, PostgreSQL (Supabase).

Lihat [plan backend](plan/PLAN_BACKEND.md) untuk diagram arsitektur, kontrak API,
aturan bisnis, dan pemetaan tugas WBS.

## Stack

- Node.js ESM + Express 5
- PostgreSQL Supabase via driver `pg`
- Autentikasi lokal: bcrypt + JWT
- Validasi manual terpusat dan error JSON konsisten

> Supabase dipakai sebagai **database PostgreSQL**. Autentikasi pengguna tetap lokal
> (`pengguna` + `password_hash`) sesuai SKPL v0.2. Jangan memakai Supabase Auth atau
> menyimpan `service_role` key di frontend.

## Menjalankan tanpa database (mode dummy)

Dari direktori `backend`, jalankan:

```bash
npm install
npm run dev:dummy
```

API tetap berjalan di `http://localhost:4000` (atau sesuai `PORT`) dengan endpoint
yang sama. Mode ini langsung memuat akun uji dan katalog ruangan. Login, pengelolaan
ruangan, serta pembuatan dan pembatalan pemesanan bisa diuji tanpa `.env`, Supabase,
migrasi, atau seeding manual.

Data yang diubah dan sesi login akan hilang saat server restart. Gunakan `npm run dev`
setelah PostgreSQL tersedia dan langkah setup di bawah selesai.

### Tes API dari terminal

Biarkan `npm run dev:dummy` tetap berjalan, lalu buka terminal kedua. Cek server:

```bash
curl -fsS http://localhost:4000/api/health
```

Jika server berjalan, responsnya `{"status":"ok"}`. Di terminal yang sama, login
dengan akun mahasiswa dummy dan simpan token dari `data.token`. Akun contoh
memakai `username`. Mahasiswa yang didaftarkan admin dapat memakai `nim`
(teks 11 digit) sebagai pengganti `username`.

```bash
TOKEN=$(curl -fsS http://localhost:4000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"sairi_mhs","password":"Mahasiswa#12345"}' \
  | node -p 'JSON.parse(require("node:fs").readFileSync(0, "utf8")).data.token')
```

Gunakan token untuk mengambil katalog ruangan:

```bash
curl -fsS http://localhost:4000/api/ruangan \
  -H "Authorization: Bearer $TOKEN"
```

Pakai header `Authorization` yang sama untuk endpoint lain yang membutuhkan login,
misalnya `/api/auth/me` atau `/api/pemesanan`. Tanpa header ini, API mengembalikan
`401 UNAUTHORIZED`. Jika port berbeda, sesuaikan URL pada semua perintah.

## Setup Supabase

1. Buat project di [Supabase](https://supabase.com).
2. Buka **Project Settings → Database → Connection string**.
3. Pilih **Session pooler** (port `5432`) untuk server Express yang berjalan terus.
   - Transaction pooler (port `6543`) lebih cocok untuk serverless.
   - Untuk migrasi dan penggunaan `pg_advisory_xact_lock`, session pooler lebih aman.
4. Salin connection string, ganti `[YOUR-PASSWORD]` dengan password database.
5. Jika password mengandung karakter khusus, URL-encode terlebih dahulu.

Contoh `.env`:

```env
PORT=4000
DATABASE_URL=postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres
DB_SSL=true
DB_POOL_MAX=10
JWT_SECRET=<hasil openssl rand -hex 32>
JWT_EXPIRES_IN=8h
FRONTEND_URL=http://localhost:5173
BCRYPT_ROUNDS=10
MAX_ACTIVE_BOOKINGS=3

SEED_ADMIN_USERNAME=admin_tu
SEED_ADMIN_PASSWORD="Admin#12345"
SEED_USER_USERNAME=sairi_mhs
SEED_USER_PASSWORD="Mahasiswa#12345"
SEED_USER_2_USERNAME=husaini_mhs
SEED_USER_2_PASSWORD="Mahasiswa#12345"
```

Buat `JWT_SECRET` acak:

```bash
openssl rand -hex 32
```

`JWT_SECRET` adalah secret aplikasi SBRK, bukan JWT secret milik Supabase.

## Menjalankan

```bash
npm install
npm run db:check
npm run db:migrate
npm run db:seed
npm run dev
```

API berjalan di `http://localhost:4000`.

Perintah lain:

```bash
npm start        # production
npm test         # unit test + tes HTTP mode dummy (Node.js 22+)
npm run db:check # cek koneksi + status migrasi
```

## Akun Uji

Tersedia otomatis pada mode dummy atau dibuat oleh `npm run db:seed` pada mode PostgreSQL:

| Username | Password | Peran |
|---|---|---|
| `admin_tu` | `Admin#12345` | ADMIN |
| `sairi_mhs` | `Mahasiswa#12345` | USER |
| `husaini_mhs` | `Mahasiswa#12345` | USER |

Kedua mode memakai 8 ruang contoh. Mode dummy dimulai dengan riwayat kosong.
Di PostgreSQL, `npm run db:seed` juga menambahkan 4 pemesanan contoh pada
10–11 Desember 2026, masing-masing 2 per mahasiswa. Menjalankan seeder lagi
dengan konfigurasi yang sama tidak menggandakan data.

Jika `.env` sudah berisi `SEED_*`, pakai kredensial tersebut saat login.
Nama akun mahasiswa untuk pemesanan contoh mengikuti `SEED_USER_USERNAME`
dan `SEED_USER_2_USERNAME`. Di `.env`, apit password yang mengandung `#` dengan
tanda kutip agar `dotenv` tidak menganggap sisanya sebagai komentar.
Password disimpan sebagai hash bcrypt.

### Registrasi mahasiswa oleh admin

Gunakan token **admin** untuk membuat akun mahasiswa. Contoh di mode dummy:

```bash
ADMIN_TOKEN=$(curl -fsS http://localhost:4000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin_tu","password":"Admin#12345"}' \
  | node -p 'JSON.parse(require("node:fs").readFileSync(0, "utf8")).data.token')

curl -i http://localhost:4000/api/auth/register \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"nim":"23051204127","nama":"Mahasiswa Baru","password":"Contoh#12345"}'
```

Response `201` berisi profil mahasiswa dengan `username` sesuai NIM dan peran
`USER`. Mahasiswa bisa langsung login dengan NIM dan password tersebut.
NIM yang sudah digunakan menghasilkan `409 NIM_DUPLIKAT`. Registrasi tanpa
token ditolak dengan `401` dan token mahasiswa ditolak dengan `403`.

## Endpoint

| Method | Path | Akses |
|---|---|---|
| GET | `/api/health` | Publik |
| POST | `/api/auth/login` | Publik |
| POST | `/api/auth/register` | ADMIN |
| POST | `/api/auth/logout` | Login |
| GET | `/api/auth/me` | Login |
| GET | `/api/ruangan` | Login |
| GET | `/api/ruangan/tersedia` | Login |
| GET | `/api/ruangan/:id` | Login |
| GET | `/api/ruangan/:id/jadwal?tanggal=YYYY-MM-DD` | Login |
| POST | `/api/ruangan` | ADMIN |
| PATCH | `/api/ruangan/:id` | ADMIN |
| DELETE | `/api/ruangan/:id` | ADMIN |
| GET | `/api/pemesanan` | Login |
| GET | `/api/pemesanan/:id` | Pemilik |
| POST | `/api/pemesanan` | Login |
| PATCH | `/api/pemesanan/:id/batal` | Pemilik |

Filter katalog:

```text
GET /api/ruangan?q=gkb&kapasitas_min=30&fasilitas=AC,Proyektor
GET /api/ruangan?termasuk_nonaktif=true   # hanya ADMIN
GET /api/ruangan/tersedia?tanggal=2026-12-03&jam_mulai=08:00&jam_selesai=10:00
GET /api/pemesanan?status=aktif&dari=2026-12-01&sampai=2026-12-31
```

### Riwayat pemesanan mahasiswa

`GET /api/pemesanan` hanya mengembalikan pemesanan milik akun yang login,
dari tanggal dan jam mulai terbaru. Gunakan `status=semua` (default), `aktif`,
`selesai`, atau `dibatalkan`. Filter `dari` dan `sampai` mencakup kedua tanggal batas.

```bash
curl -fsS 'http://localhost:4000/api/pemesanan?status=aktif' \
  -H "Authorization: Bearer $TOKEN"
```

Gunakan `data[].status_tampil` untuk status terkini, termasuk `SELESAI` yang
dihitung dari waktu selesai dalam WIB. Untuk detail, panggil
`GET /api/pemesanan/:id` dengan `booking_id`. Akses detail milik akun lain
menghasilkan `404 BOOKING_NOT_FOUND`, termasuk bagi admin.

### Melihat jadwal keterisian ruangan

Pakai `ruang_id` dari katalog dan tanggal yang ingin dilihat. Contoh untuk
ruang `1` hari ini (WIB):

```bash
TANGGAL=$(TZ=Asia/Jakarta date +%F)
curl -fsS "http://localhost:4000/api/ruangan/1/jadwal?tanggal=$TANGGAL" \
  -H "Authorization: Bearer $TOKEN"
```

`data.slot_terisi` berisi jam mulai dan selesai dari pemesanan aktif semua
pengguna, diurutkan dari yang paling awal. Contoh: `[{"jam_mulai":"08:00","jam_selesai":"09:00"}]`.
Slot yang sudah selesai atau dibatalkan tidak ditampilkan. Tanpa pemesanan aktif
hasilnya `[]`. Identitas dan keperluan pemesan tidak ditampilkan.

### Aturan pemesanan

- Durasi maksimal **2 jam** per pemesanan. Jam yang bersentuhan, misalnya
  08:00–09:00 dan 09:00–10:00, diperbolehkan. Jadwal bentrok menghasilkan `409 BOOKING_CONFLICT`.
- Setiap mahasiswa dapat memiliki **3 pemesanan aktif** secara bersamaan di seluruh
  ruangan dan tanggal. Jika penuh, API mengembalikan `409 BOOKING_QUOTA_EXCEEDED`.
  Pembatalan atau berlalunya jam selesai membebaskan kuota. Admin tidak dikenai kuota ini.
- Atur `MAX_ACTIVE_BOOKINGS` ke bilangan bulat positif lalu restart server untuk
  mengubah batas, misalnya `MAX_ACTIVE_BOOKINGS=2 npm run dev:dummy`.

## Troubleshooting Supabase

- **`password authentication failed`** — cek password dan URL-encoding.
- **`self-signed certificate` / SSL error** — pastikan `DB_SSL=true`.
- **`ECONNREFUSED` / timeout** — gunakan Session Pooler (IPv4) atau cek Network Restrictions.
- **`prepared statement already exists`** — gunakan Session Pooler port `5432`, bukan
  transaction pooler port `6543`.
- **Project pause** — project Supabase free tier dapat pause karena tidak aktif; buka
  dashboard untuk mengaktifkan kembali.

## Struktur

```text
db/
  migrations/       DDL berurutan
  migrate.js        runner migrasi
  seed.js           data akun, ruangan, dan pemesanan contoh
  check.js          cek koneksi database
src/
  config/           env dan pool PostgreSQL
  middlewares/      auth, role, error
  modules/
    auth/           registrasi oleh admin, login, logout, profil
    ruangan/        katalog dan CRUD admin
    pemesanan/      ketersediaan, kuota, bentrok, riwayat, dan pembatalan
  routes/           mounting endpoint
tests/unit/         validasi, bentrok, kode booking, token, password
tests/integration/  tes HTTP mode dummy untuk autentikasi, kuota, jadwal, riwayat
```
