# Backend SBRK

REST API **Sistem Booking Ruang Kelas Mandiri** untuk mencari ruangan, melihat
jadwal, membuat dan membatalkan pemesanan, serta mengelola ruangan dan akun
mahasiswa. API memakai Node.js (ESM), Express 5 dan PostgreSQL melalui `pg`.
Supabase menyimpan data. Login SBRK menggunakan tabel `pengguna`, bcrypt dan JWT,
terpisah dari akun dashboard maupun Supabase Auth.

**URL lokal:** `http://localhost:4000/api` · **Zona waktu:** WIB (`Asia/Jakarta`)

[Mulai cepat](#mulai-cepat) · [Konfigurasi](#konfigurasi) · [Referensi API](#referensi-api) ·
[Uji API dari terminal](#uji-api-dari-terminal) · [Deploy gratis di Render](#deploy-gratis-di-render) ·
[Pemecahan masalah](#pemecahan-masalah)

## Mulai cepat

Gunakan Node.js 22+ (disarankan 24 LTS) dan npm. Dari direktori utama repositori:

```bash
cd backend
npm ci
```

Semua perintah `npm` berikut dijalankan dari `backend/`. Pilih **satu** mode:

| Kebutuhan | Perintah | Penyimpanan |
|---|---|---|
| Integrasi dengan Supabase tim | `npm run dev` | PostgreSQL, data tetap ada setelah restart |
| Mencoba API tanpa database | `npm run dev:dummy` | Memori, data dan sesi hilang saat restart |
| Menjalankan server di hosting | `npm start` | PostgreSQL, tanpa pemantauan perubahan file |

### Dengan Supabase tim

Jika `backend/.env` sudah terisi dan tim database sudah menyiapkan tabel, cukup:

```bash
npm run db:check
npm run dev
```

`db:check` membaca informasi koneksi dan daftar migrasi. Jika gagal, periksa
[konfigurasi](#konfigurasi) terlebih dahulu. Database tim yang sudah siap tidak
perlu dimigrasi atau diisi data contoh lagi.

### Tanpa database

```bash
npm run dev:dummy
```

Mode ini bisa langsung dijalankan tanpa `.env`. Server memuat tiga akun uji,
delapan ruangan dan riwayat kosong. Pesan startup memuat `(mode dummy)`.
Mode ini tidak tersedia saat `NODE_ENV=production`.

### Cek server dan jalankan tes

Biarkan server berjalan. Buka terminal kedua di `backend/`:

```bash
curl -fsS http://localhost:4000/api/health
npm test
```

- `{"status":"ok"}` berarti server HTTP merespons. Endpoint ini **tidak
  memeriksa database**. Untuk menguji koneksi dari aplikasi, lakukan login
  dan ambil katalog dalam mode PostgreSQL.
- `npm test` menjalankan tes unit dan integrasi HTTP dengan data dummy di port
  sementara. Tes ini dapat dijalankan tanpa server aktif atau akses Supabase.

## Konfigurasi

Jika `.env` belum ada, buat dari [`.env.example`](.env.example):

```bash
cp -i .env.example .env
openssl rand -hex 32
```

Masukkan hasil `openssl` sebagai `JWT_SECRET` aplikasi. Simpan `.env` hanya di
mesin lokal. Setelah mengubah nilainya, hentikan server dengan `Ctrl+C` dan
jalankan ulang perintah untuk mode yang dipilih.

### Koneksi PostgreSQL

Gunakan `DATABASE_URL` dari tim database atau buka proyek Supabase → **Connect →
Session pooler** (port `5432`). Salin URI lengkap, termasuk host sesuai proyek.
Ganti `[YOUR-PASSWORD]` dengan password database. Lakukan URL encoding hanya pada
bagian password jika mengandung karakter khusus, misalnya `@` → `%40`, `#` → `%23`.

```dotenv
DATABASE_URL=postgresql://postgres.<project-ref>:<password>@<host-pooler>:5432/postgres
DB_SSL=true
```

Untuk PostgreSQL lokal tanpa TLS, gunakan URI lokal dan `DB_SSL=false`.
Lihat juga [panduan koneksi Supabase](https://supabase.com/docs/guides/database/connecting-to-postgres).

### Variabel lingkungan

| Variabel | Nilai bawaan | Fungsi |
|---|---|---|
| `DATABASE_URL` | Wajib di mode PostgreSQL | URI `postgresql://` atau `postgres://` |
| `JWT_SECRET` | Wajib di mode PostgreSQL | Kunci penandatanganan JWT, minimal 32 karakter. Mode dummy membuat kunci baru setiap startup. |
| `NODE_ENV` | `development` | Gunakan `production` di hosting. |
| `PORT` | `4000` | Port HTTP, 1–65535. Di Render gunakan nilai otomatis. |
| `DB_SSL` | `false` | Isi `true` untuk koneksi Supabase. |
| `DB_POOL_MAX` | `10` | Maksimum koneksi PostgreSQL per proses, 1–50. |
| `JWT_EXPIRES_IN` | `8h` | Masa berlaku token, misalnya `30m` atau `8h`. |
| `FRONTEND_URL` | `http://localhost:5173` | Origin yang diizinkan CORS. Pisahkan beberapa origin dengan koma, tanpa path atau `/` di akhir. |
| `BCRYPT_ROUNDS` | `10` | Faktor biaya hashing password baru. |
| `MAX_ACTIVE_BOOKINGS` | `3` | Kuota pemesanan aktif per mahasiswa, bilangan bulat positif. |
| `SEED_*` | [Data contoh](src/config/seedData.js) | Username dan password untuk mode dummy dan `db:seed`. |

### Database pengembangan baru

Untuk database kosong, pastikan `DATABASE_URL` menunjuk ke database tujuan,
lalu jalankan:

```bash
npm run db:check
npm run db:migrate
npm run db:seed
npm run db:check
```

- `db:migrate` menjalankan berkas SQL di [`db/migrations/`](db/migrations/)
  sesuai urutan nama. Tabel `schema_migrations` mencatat berkas yang sudah
  diterapkan. Tabel aplikasi: `pengguna`, `ruangan`, `pemesanan`.
- `db:seed` bersifat opsional. Pada database kosong, perintah ini menambahkan
  tiga akun, delapan ruangan dan empat pemesanan contoh pada 10–11 Desember 2026.
  Data dengan username, kode ruang atau kode booking yang sama dilewati.

### Akun uji

| Username bawaan | Peran | Pasangan variabel di `.env` |
|---|---|---|
| `admin_tu` | `ADMIN` | `SEED_ADMIN_USERNAME`, `SEED_ADMIN_PASSWORD` |
| `sairi_mhs` | `USER` | `SEED_USER_USERNAME`, `SEED_USER_PASSWORD` |
| `husaini_mhs` | `USER` | `SEED_USER_2_USERNAME`, `SEED_USER_2_PASSWORD` |

Password dummy bawaan tercantum di [`.env.example`](.env.example). Jika ada
`SEED_*` di `.env`, mode dummy menggunakan nilai tersebut. Apit nilai yang
mengandung `#` dengan tanda kutip agar tidak terpotong sebagai komentar.

Di PostgreSQL, login memeriksa hash bcrypt yang tersimpan. Mengubah `SEED_*`
atau menjalankan ulang `db:seed` **tidak mereset password akun yang sudah ada**.

## Referensi API

Semua path di bawah diawali `/api`. Kirim body sebagai JSON dengan
`Content-Type: application/json` (maksimal 100 KB). Selain endpoint publik,
sertakan `Authorization: Bearer <token>` dari `data.token` hasil login.

| Metode | Path | Akses | Respons sukses |
|---|---|---|---|
| GET | `/health` | Publik | `200` Status HTTP server |
| POST | `/auth/login` | Publik | `200` Token dan profil |
| POST | `/auth/register` | ADMIN | `201` Profil mahasiswa baru |
| GET | `/auth/me` | Login | `200` Profil sendiri |
| POST | `/auth/logout` | Login | `204` Tanpa body |
| GET | `/ruangan` | Login | `200` Katalog dan jumlah hasil |
| GET | `/ruangan/tersedia` | Login | `200` Ruang tersedia pada rentang waktu |
| GET | `/ruangan/:id` | Login | `200` Detail ruangan |
| GET | `/ruangan/:id/jadwal` | Login | `200` Slot terisi pada satu tanggal |
| POST | `/ruangan` | ADMIN | `201` Ruangan baru |
| PATCH | `/ruangan/:id` | ADMIN | `200` Ruangan setelah perubahan |
| DELETE | `/ruangan/:id` | ADMIN | `200` ID dan `dihapus: true` |
| GET | `/pemesanan` | Login | `200` Riwayat sendiri |
| POST | `/pemesanan` | Login | `201` Detail dan kode booking |
| GET | `/pemesanan/:id` | Pemilik | `200` Detail pemesanan |
| PATCH | `/pemesanan/:id/batal` | Pemilik | `200` Pemesanan yang dibatalkan |

`Login` mencakup `USER` dan `ADMIN`. Gunakan `ruang_id` atau `booking_id`
sebagai `:id`, bukan kode ruang atau kode booking. Respons sukses umumnya
berbentuk `{"data": ...}`. Daftar juga mengembalikan `meta.total`.

### Autentikasi dan registrasi

`POST /auth/login` menerima `password` dan salah satu dari `username` atau
`nim`. Kirim NIM sebagai **teks 11 digit** agar angka nol di depan tetap ada.
Username yang diawali angka juga divalidasi sebagai NIM.

```json
{"nim":"23051204127","password":"Contoh#12345"}
```

Respons login memuat `data.token` dan `data.pengguna` dengan `user_id`,
`username`, `nama`, `peran`. Logout menaikkan `token_version`, sehingga
seluruh token lama akun tersebut tidak lagi berlaku.

Hanya admin yang dapat memanggil `POST /auth/register`. Contoh body:

```json
{"nim":"23051204127","nama":"Mahasiswa Baru","password":"Contoh#12345"}
```

Nama harus berisi 1–100 karakter dan password 6–72 karakter (maksimal 72 byte
saat registrasi). Akun baru memakai NIM sebagai `username` dan peran `USER`.

### Katalog, jadwal dan pengelolaan ruangan

- `GET /ruangan?q=gkb&kapasitas_min=30&fasilitas=AC,Proyektor` mencari kode,
  nama atau gedung. Ruang harus memiliki **semua** fasilitas yang diminta.
  Gunakan ejaan dan kapitalisasi yang sama dengan katalog.
- `termasuk_nonaktif=true` pada katalog hanya tersedia bagi admin.
- `GET /ruangan/tersedia` wajib menerima `tanggal`, `jam_mulai` dan
  `jam_selesai`. Filter `q`, `kapasitas_min` dan `fasilitas` juga berlaku.
  Respons menyertakan rentang waktu pencarian di `meta`.
- `GET /ruangan/:id/jadwal?tanggal=YYYY-MM-DD` mengembalikan `data.ruang_id`,
  `data.tanggal` dan `data.slot_terisi`, misalnya
  `[{"jam_mulai":"08:00","jam_selesai":"09:00"}]`. Hanya slot aktif yang
  ditampilkan, diurutkan menurut jam mulai, tanpa identitas atau keperluan pemesan.

Contoh body `POST /ruangan`:

```json
{
  "kode_ruang": "GKB-301",
  "nama_ruang": "Ruang Kuliah 301",
  "gedung": "GKB",
  "lantai": "Lantai 3",
  "kapasitas": 40,
  "fasilitas": ["AC", "Proyektor"],
  "status_aktif": true
}
```

Kode ruang harus unik dan disimpan dalam huruf kapital. Kapasitas harus berupa
bilangan bulat positif. `fasilitas` dan `status_aktif` opsional, dengan nilai
bawaan `[]` dan `true`. `PATCH` menerima sebagian field, misalnya
`{"status_aktif":false}`. Gunakan ini untuk menutup ruang yang memiliki
riwayat pemesanan karena ruang tersebut tidak dapat dihapus.

### Pemesanan dan riwayat

- Gunakan tanggal `YYYY-MM-DD` dan jam `HH:mm` dalam WIB. Untuk pencarian dan
  pemesanan, jam mulai harus di masa depan, jam selesai lebih besar pada hari
  yang sama dan durasi maksimal **2 jam**. `keperluan` wajib 5–255 karakter.
- Hasil pencarian tidak mengunci slot. Saat membuat pemesanan, backend
  memeriksa ulang ruangan, bentrok dan kuota dalam transaksi. Dua permintaan
  bersamaan pada slot yang sama hanya dapat menghasilkan satu pemesanan.
  Rentang bersebelahan seperti 08:00–09:00 dan 09:00–10:00 diperbolehkan.
- Mahasiswa dapat memiliki maksimal **3 pemesanan aktif** secara bawaan,
  dihitung lintas ruang dan tanggal. Admin tidak terkena kuota ini.
  Pembatalan atau berlalunya jam selesai membebaskan kuota.
- `POST /pemesanan` menghasilkan `booking_id` dan `kode_booking` unik
  berformat `SBRK-YYYYMMDD-XXXXXX`. Hanya pemilik yang dapat membatalkan
  pemesanan aktif **sebelum jam mulai**. Slot langsung tersedia kembali.
- `GET /pemesanan?status=aktif&dari=2026-12-01&sampai=2026-12-31` memfilter
  riwayat sendiri, termasuk kedua tanggal batas, dari yang terbaru. Semua
  filter opsional. Nilai `status`: `semua` (bawaan), `aktif`, `selesai`, `dibatalkan`.
- Untuk tampilan, gunakan `status_tampil` (`AKTIF`, `SELESAI`, `DIBATALKAN`).
  `SELESAI` dihitung dari jam selesai; `status` di database tetap `AKTIF`
  jika pemesanan tidak dibatalkan. Admin juga hanya dapat melihat riwayat sendiri.

### Respons kesalahan

Gunakan `code` untuk menentukan tindakan di aplikasi. `details` berisi
kesalahan per field bila tersedia.

```json
{
  "message": "Data pemesanan tidak valid.",
  "code": "VALIDATION_ERROR",
  "details": [{"field":"jam_selesai","message":"Durasi pemesanan maksimal 2 jam per sesi."}]
}
```

| HTTP | Kode | Tindakan |
|---|---|---|
| 400 | `INVALID_JSON`, `VALIDATION_ERROR` | Periksa JSON dan `details`. |
| 401 | `INVALID_CREDENTIALS`, `UNAUTHORIZED` | Periksa kredensial atau login kembali. |
| 403 | `FORBIDDEN` | Periksa peran atau kepemilikan pemesanan. |
| 404 | `NOT_FOUND`, `ROOM_NOT_FOUND`, `BOOKING_NOT_FOUND` | Periksa path dan ID. Detail pemesanan pengguna lain juga menghasilkan 404. |
| 409 | `NIM_DUPLIKAT`, `KODE_RUANG_DUPLIKAT`, `DUPLICATE_DATA` | Gunakan identitas atau kode yang belum terdaftar. |
| 409 | `ROOM_INACTIVE`, `ROOM_HAS_BOOKINGS` | Pilih ruang aktif atau nonaktifkan ruang yang memiliki riwayat. |
| 409 | `BOOKING_CONFLICT`, `BOOKING_QUOTA_EXCEEDED` | Cari slot lain atau periksa kuota aktif. |
| 409 | `BOOKING_NOT_ACTIVE`, `BOOKING_ALREADY_STARTED` | Muat ulang status; pemesanan tidak bisa dibatalkan. |
| 500 | `INTERNAL_ERROR`, `BOOKING_CODE_UNAVAILABLE` | Periksa log server dan koneksi database. |

## Uji API dari terminal

Contoh berikut menggunakan Bash, `curl`, `jq` dan GNU `date` (Fedora/Linux).
Jika `jq` belum tersedia di Fedora, pasang dengan `sudo dnf install jq`.
Jalankan berurutan di terminal kedua. Gunakan **mode dummy** untuk mencoba
seluruh alur tanpa menulis data ke Supabase.

### 1. Login dan baca profil

Fungsi ini meminta password tanpa menampilkannya dan menyimpan token dalam
variabel shell. Sesuaikan username dengan [akun uji](#akun-uji) yang digunakan.

```bash
API=http://localhost:4000/api
login_sbrk() {
  local password
  IFS= read -rsp "Password $1: " password
  printf '\n' >&2
  printf '%s' "$password" | jq -Rs --arg username "$1" '{username: $username, password: .}' |
    curl -sS "$API/auth/login" -H 'Content-Type: application/json' --data-binary @- |
    jq -er '.data.token // error(.code // "Login gagal")'
}

TOKEN=$(login_sbrk sairi_mhs)
AUTH="Authorization: Bearer $TOKEN"
curl -fsS "$API/auth/me" -H "$AUTH" | jq
curl -fsS "$API/ruangan" -H "$AUTH" | jq
```

### 2. Cari ruangan dan buat pemesanan

Cari ruang kosong besok pukul 08:00–10:00 WIB. Jika `meta.total` nol, pilih
waktu lain sebelum melanjutkan.

```bash
TANGGAL=$(TZ=Asia/Jakarta date -d tomorrow +%F)
SLOT="tanggal=$TANGGAL&jam_mulai=08:00&jam_selesai=10:00"
TERSEDIA=$(curl -fsS "$API/ruangan/tersedia?$SLOT" -H "$AUTH")
jq '{meta, ruangan: [.data[] | {ruang_id, kode_ruang}]}' <<<"$TERSEDIA"
```

Pakai `ruang_id` pertama dari hasil pencarian. Simpan `booking_id` dari
respons `201` untuk menguji detail dan pembatalan.

```bash
RUANG=$(jq -er '.data[0].ruang_id // error("Tidak ada ruang tersedia")' <<<"$TERSEDIA")
BODY=$(jq -n --argjson ruang "$RUANG" --arg tanggal "$TANGGAL" '{
  ruang_id: $ruang, tanggal: $tanggal, jam_mulai: "08:00",
  jam_selesai: "10:00", keperluan: "Diskusi kelompok SBRK"
}')
HASIL=$(curl -sS "$API/pemesanan" -H "$AUTH" -H 'Content-Type: application/json' -d "$BODY")
jq . <<<"$HASIL"
ID=$(jq -er '.data.booking_id // error(.code)' <<<"$HASIL")
```

### 3. Cek bentrok, jadwal, riwayat dan pembatalan

```bash
# Permintaan identik harus ditolak dengan 409 BOOKING_CONFLICT.
curl -i "$API/pemesanan" -H "$AUTH" -H 'Content-Type: application/json' -d "$BODY"
curl -fsS "$API/ruangan/$RUANG/jadwal?tanggal=$TANGGAL" -H "$AUTH" | jq
curl -fsS "$API/pemesanan?status=aktif" -H "$AUTH" | jq
curl -fsS "$API/pemesanan/$ID" -H "$AUTH" | jq

# Pembatalan menghasilkan DIBATALKAN dan ruang kembali tersedia.
curl -fsS -X PATCH "$API/pemesanan/$ID/batal" -H "$AUTH" | jq
curl -fsS "$API/ruangan/tersedia?$SLOT" -H "$AUTH" | jq '.data[].ruang_id'
```

### 4. Cek akses admin dan logout

```bash
# Token mahasiswa: 403 FORBIDDEN.
curl -i "$API/ruangan?termasuk_nonaktif=true" -H "$AUTH"

# Registrasi dengan token admin: 201, atau 409 jika NIM sudah terdaftar.
ADMIN_TOKEN=$(login_sbrk admin_tu)
curl -i "$API/auth/register" -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"nim":"23051204127","nama":"Mahasiswa Baru","password":"Contoh#12345"}'

# Logout: 204. Permintaan profil memakai token lama: 401.
curl -i -X POST "$API/auth/logout" -H "Authorization: Bearer $ADMIN_TOKEN"
curl -i -X POST "$API/auth/logout" -H "$AUTH"
curl -i "$API/auth/me" -H "$AUTH"
unset ADMIN_TOKEN TOKEN AUTH
```

## Deploy gratis di Render

Untuk demo, gunakan **Render Web Service – Free** untuk Express dan pertahankan
database Supabase tim. Data pemesanan tetap tersimpan di Supabase saat proses
Render berhenti atau di-deploy ulang.

### 1. Siapkan repositori dan database

Pastikan `npm test` dan `npm run db:check` berhasil. Sebelum membuka akses
publik, ganti kredensial akun contoh yang masih memakai password bawaan di
database dan gunakan `JWT_SECRET` baru khusus hosting. Pastikan commit yang
akan dijalankan Render sudah ada di GitHub:

```bash
git push origin main
```

### 2. Buat Web Service

Buka [Render Dashboard](https://dashboard.render.com/) → **New → Web Service**.
Hubungkan akun GitHub, pilih repositori SBRK dan isi:

| Pengaturan | Nilai |
|---|---|
| Name | Nama unik, misalnya `sbrk-api` jika tersedia |
| Language / Runtime | `Node` |
| Branch | `main` |
| Region | `Singapore` jika tersedia |
| Root Directory | `backend` |
| Build Command | `npm ci` |
| Start Command | `npm start` |
| Compute Plan / Instance Type | **Free** |
| Health Check Path | `/api/health` |

Dengan **Root Directory** di atas, Render menjalankan perintah langsung dari
folder yang berisi `package.json` dan `package-lock.json`. Migrasi dan seeding
tidak perlu ditambahkan ke build atau startup.

### 3. Isi Environment Variables

Masukkan setiap pasangan nama dan nilai di Render. Ganti bagian dalam `<...>`
dengan nilai sebenarnya. Untuk frontend yang masih berjalan lokal, gunakan
`FRONTEND_URL=http://localhost:5173`.

```dotenv
NODE_ENV=production
NODE_VERSION=24.x
DATABASE_URL=<URI Session pooler Supabase>
DB_SSL=true
DB_POOL_MAX=10
JWT_SECRET=<hasil openssl rand -hex 32 yang baru>
JWT_EXPIRES_IN=8h
FRONTEND_URL=https://<domain-frontend>
MAX_ACTIVE_BOOKINGS=3
```

Render menyediakan `PORT` otomatis. `SEED_*` tidak diperlukan untuk menjalankan
API dengan database yang sudah terisi. Simpan `DATABASE_URL` dan `JWT_SECRET`
hanya di backend.

### 4. Deploy dan verifikasi

Klik **Deploy Web Service**. Setelah status **Live**, salin URL HTTPS dari
dashboard, misalnya `https://nama-layanan.onrender.com`. Masukkan URL itu
tanpa `/api` ketika diminta:

```bash
read -rp "URL HTTPS dari Render: " RENDER_URL
API="${RENDER_URL%/}/api"
curl -fsS "$API/health"
```

Harapkan `{"status":"ok"}`. Untuk memastikan Render bisa membaca Supabase,
jalankan contoh [login dan baca profil](#1-login-dan-baca-profil) **mulai
dari fungsi `login_sbrk`** agar `API` tetap menunjuk ke Render. Gunakan akun
yang ada di database. Profil dan katalog ruangan seharusnya tampil.

Bagikan URL **termasuk `/api`** kepada tim frontend. Jika frontend berpindah
domain, perbarui `FRONTEND_URL` di Render dan terapkan ulang konfigurasi.
Contoh dua origin: `http://localhost:5173,https://sbrk.example.org`.

**Batas paket gratis:** setelah 15 menit tanpa trafik masuk, layanan dapat
berhenti sementara. Permintaan berikutnya bisa memerlukan sekitar satu menit.
Kuota 750 jam instance gratis per bulan dibagi dalam satu workspace; bandwidth
dan menit build juga terbatas. Coba `/api/health` sebelum presentasi.

Dokumentasi Render: [Express](https://render.com/docs/deploy-node-express-app) ·
[Root Directory](https://render.com/docs/monorepo-support) ·
[batas paket Free](https://render.com/docs/free).

## Pemecahan masalah

| Gejala | Langkah pemeriksaan |
|---|---|
| `Port 4000 sudah digunakan` atau `node --watch` menunggu perubahan | Cek `ss -ltnp 'sport = :4000'`. Hentikan server lama dengan `Ctrl+C` atau jalankan `PORT=4001 npm run dev` dan sesuaikan URL API. |
| `/` menghasilkan `404` | Gunakan `/api/health`. Backend hanya menyediakan endpoint di bawah `/api`. |
| `db:check` timeout atau `EAUTHQUERY` | Cek status proyek Supabase, jalankan `SELECT 1;` di SQL Editor, lalu periksa URI Session pooler, port `5432` dan pembatasan jaringan. Jika proyek `Paused`, aktifkan kembali. |
| `password authentication failed` saat `db:check` | Periksa password PostgreSQL dan URL encoding pada `DATABASE_URL`. |
| Kesalahan TLS/SSL | Periksa `DB_SSL=true` dan host pooler yang disalin dari Supabase. |
| Login `401 INVALID_CREDENTIALS` | Periksa akun SBRK pada mode yang sedang aktif. Password database dan password akun aplikasi berbeda. |
| `401 UNAUTHORIZED` setelah login | Kirim header Bearer, cek masa berlaku JWT, lalu login lagi jika sudah logout atau server dummy restart. |
| Berhasil di `curl`, tetapi browser menolak CORS | Cocokkan protokol, domain dan port origin frontend dengan `FRONTEND_URL`, lalu restart atau deploy ulang. |
| Render gagal menemukan `package.json` | Pastikan Root Directory `backend` dan `backend/package-lock.json` ada di GitHub. |
| Health berhasil tetapi login menghasilkan `500` | Periksa log server, variabel lingkungan pada layanan yang berjalan, koneksi Supabase dan tabel hasil migrasi. |

## Struktur backend

```text
db/
  migrations/       SQL untuk pengguna, ruangan dan pemesanan
  check.js          Pemeriksaan koneksi dan status migrasi
  migrate.js        Penerapan migrasi berurutan
  seed.js           Data contoh PostgreSQL
src/
  server.js         Membuka port dan menangani kegagalan startup
  app.js            Express, CORS, JSON, routing dan error handler
  config/           Environment, pool PostgreSQL, repositori dan data dummy
  middlewares/      Autentikasi, otorisasi dan respons kesalahan
  modules/
    auth/           Registrasi, login, profil dan logout
    ruangan/        Katalog, filter dan CRUD admin
    pemesanan/      Ketersediaan, jadwal, kuota, bentrok, riwayat dan pembatalan
  routes/           Pemetaan endpoint /api
  utils/            JWT, password, waktu WIB dan kode booking
tests/
  unit/             Validasi, bentrok, kode booking, JWT dan password
  integration/      Pengujian HTTP dengan mode dummy
  helpers/          Server sementara untuk tes
```
