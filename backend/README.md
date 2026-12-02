# Backend SBRK

REST API Sistem Booking Ruang Kelas Mandiri (SBRK) — Node.js, Express, PostgreSQL (Supabase).

## Stack

- Node.js ESM + Express 5
- PostgreSQL Supabase via driver `pg`
- Autentikasi lokal: bcrypt + JWT
- Validasi manual terpusat dan error JSON konsisten

> Supabase dipakai sebagai **database PostgreSQL**. Autentikasi pengguna tetap lokal
> (`pengguna` + `password_hash`) sesuai SKPL v0.2. Jangan memakai Supabase Auth atau
> menyimpan `service_role` key di frontend.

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

SEED_ADMIN_USERNAME=admin
SEED_ADMIN_PASSWORD=Admin#12345
SEED_USER_USERNAME=23051204126
SEED_USER_PASSWORD=Mahasiswa#12345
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
npm test         # unit test
npm run db:check # cek koneksi + status migrasi
```

## Akun Uji

Dibuat oleh `npm run db:seed`:

| Username | Password | Peran |
|---|---|---|
| `admin` | `Admin#12345` | ADMIN |
| `23051204126` | `Mahasiswa#12345` | USER |

Ubah password seed melalui environment sebelum menjalankan seeder. Password disimpan
sebagai hash bcrypt.

## Endpoint

| Method | Path | Akses |
|---|---|---|
| GET | `/api/health` | Publik |
| POST | `/api/auth/login` | Publik |
| POST | `/api/auth/logout` | Login |
| GET | `/api/auth/me` | Login |
| GET | `/api/ruangan` | Login |
| GET | `/api/ruangan/tersedia` | Login |
| GET | `/api/ruangan/:id` | Login |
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

Nilai `status` riwayat: `semua`, `aktif`, `selesai`, `dibatalkan`.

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
  seed.js           data akun dan ruangan dummy
  check.js          cek koneksi database
src/
  config/           env dan pool PostgreSQL
  middlewares/      auth, role, error
  modules/
    auth/           login, logout, profil
    ruangan/        katalog dan CRUD admin
  routes/           mounting endpoint
tests/unit/         unit test validasi, token, password
```
