# Rencana Implementasi Backend SBRK

- **Proyek:** Sistem Booking Ruang Kelas Mandiri (SBRK)
- **Dokumen acuan:** `SKPL_SBRK_Revisi.pdf` (v0.2, 12 November 2026) dan `Gantt Chart SBRK - WBS Dictionary.pdf`
- **Fokus:** Backend — autentikasi, katalog, jadwal, pemesanan, riwayat, dan pembatalan.
- **Status:** API inti tersedia dalam mode dummy. Migrasi, seeding, dan alur pemesanan telah diuji pada PostgreSQL 17 lokal.
- **Pembaruan:** 16 Desember 2026 — cakupan tambahan PIC Utama Back-end pada §3.3 dan §14.

---

## 1. Tujuan

Membangun REST API backend MVP SBRK yang:

1. Menyediakan login/logout lokal dengan password ter-hash dan pembatasan akses berbasis peran.
2. Menyajikan katalog ruangan beserta kapasitas, lokasi, fasilitas, dan status aktif.
3. Menyediakan pencarian ruangan yang tersedia berdasarkan tanggal dan rentang waktu.
4. Menerima pemesanan ruangan dan menolak pemesanan yang bentrok.
5. Mencegah double-booking walaupun dua permintaan masuk hampir bersamaan.
6. Menyediakan riwayat pemesanan milik pengguna.
7. Memungkinkan pemilik membatalkan pemesanan yang belum dimulai dan melepaskan slot secara otomatis.
8. Memungkinkan admin mendaftarkan akun mahasiswa lokal dengan NIM.
9. Membatasi jumlah booking aktif per mahasiswa dan menyajikan jadwal keterisian tanpa identitas pemesan.

Implementasi harus mendukung PostgreSQL dan mode dummy (`npm run dev:dummy`).
Mode dummy menyimpan data di memori dan mengatur ulang seluruh sesi dan perubahan saat restart.

---

## 2. Baseline Sebelum Implementasi (2 Desember 2026)

| Komponen | Kondisi awal | Kesenjangan awal |
|---|---|---|
| Runtime | Node.js ESM (`"type": "module"`) | — |
| Framework | Express 5 | Belum ada route bisnis |
| Database | PostgreSQL via `pg.Pool` di `src/config/db.js` | Belum ada skema, migrasi, seeder, atau transaksi |
| Auth | Dependensi `bcryptjs` dan `jsonwebtoken` sudah ada | Belum ada implementasi |
| Route | Hanya `GET /api/health` | Seluruh endpoint inti belum ada |
| Error handling | Global handler sederhana (`{ message }`) | Belum ada kode error, validasi, dan pemetaan status |
| Struktur | `config/`, `routes/` | Belum ada controller, service, repository, middleware, test |
| Environment | `.env.example` berisi `PORT`, `DATABASE_URL`, `DB_SSL`, `JWT_SECRET`, `FRONTEND_URL` | Belum ada validasi env saat startup |
| Test | Belum ada | Perlu unit test dan integration test |
| Frontend | Folder masih kosong | Kontrak API harus ditetapkan lebih dulu |

Untuk cara menjalankan implementasi saat ini, lihat [README backend](../README.md).

---

## 3. Ruang Lingkup

### 3.1 Termasuk MVP

| Kebutuhan SKPL | Implementasi backend |
|---|---|
| FR-01 Login/logout | `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` |
| FR-02 Katalog ruang | `GET /api/ruangan`, `GET /api/ruangan/:id` |
| FR-03 Pencarian ketersediaan | `GET /api/ruangan/tersedia` |
| FR-04 Pemesanan ruang | `POST /api/pemesanan`, durasi maksimal 2 jam |
| FR-05 Validasi bentrok | Deteksi overlap + penguncian transaksi |
| FR-06 Konfirmasi booking | Kode booking unik dan ringkasan transaksi |
| FR-07 Riwayat booking | `GET /api/pemesanan` (hanya milik pengguna login) |
| FR-08 Pembatalan booking | `PATCH /api/pemesanan/:id/batal` |
| FR-09 CRUD data ruang | `POST/PATCH/DELETE /api/ruangan` khusus admin |

NFR yang menjadi target langsung:

- **NFR-03 Integritas data:** tidak ada dua booking `AKTIF` yang tumpang tindih pada ruang dan tanggal yang sama.
- **NFR-04 Keamanan dasar:** password di-hash, admin dibatasi, input divalidasi.
- **NFR-06 Keandalan:** respons sukses hanya diberikan setelah data benar-benar tersimpan.
- **NFR-07 Pemeliharaan:** modul dipisah agar katalog, booking, dan validasi dapat diubah tanpa merombak seluruh aplikasi.

### 3.2 Ditunda / Di Luar Lingkup

Tetap mengikuti SKPL v0.2:

- Registrasi publik, SSO/OAuth/SIAKAD.
- Approval TU, pembatalan darurat oleh admin, notifikasi.
- QR E-Pass, check-in, pengambilan kunci, no-show, auto-release.
- Relokasi otomatis, prioritas dosen, integrasi jadwal KRS.
- WebSocket/SSE, public live board, pembaruan real-time.
- Dashboard analitik, laporan institusi, aplikasi mobile.
- Penghapusan permanen data booking (booking hanya berubah status).

### 3.3 Catatan perbedaan SKPL vs Gantt Chart

| Gantt WBS | SKPL v0.2 | Keputusan rencana |
|---|---|---|
| 1.4.3.1 Registrasi & login mahasiswa | FR-01 memakai akun uji lokal | Admin mendaftarkan mahasiswa melalui `POST /api/auth/register`. Peran selalu `USER`. |
| 1.4.3.3 Validasi NIM | SKPL memakai `username` | Gunakan NIM sebagai `username` mahasiswa baru. Format awal: teks 11 digit sesuai contoh akun uji. Login juga menerima `nim`; nama akun admin dan akun uji lama tetap didukung. |
| 1.4.5.3 Kuota reservasi aktif | SKPL mengatur durasi maksimal 2 jam | Batasi durasi dan jumlah booking aktif per mahasiswa. WBS belum menetapkan angkanya; nilai awal `MAX_ACTIVE_BOOKINGS=3` dapat diubah. |
| 1.4.6.4 menyebut sinkronisasi real-time | WebSocket/SSE out of scope | Frontend cukup memuat ulang data setelah respons API; backend tidak menyediakan WebSocket. |
| 1.4.7.1 Jadwal keterisian | Pendukung kalender | `GET /api/ruangan/:id/jadwal?tanggal=YYYY-MM-DD` menampilkan slot aktif, terurut menurut jam mulai. |
| 1.4.8.1 Riwayat pemesanan | FR-07 riwayat | Gunakan `GET /api/pemesanan` yang sudah ada, dengan filter `status`, `dari`, dan `sampai`. |

---

## 4. Keputusan Desain

| No | Keputusan | Alasan |
|---|---|---|
| D-01 | REST JSON di bawah `/api`, nama resource Bahasa Indonesia (`/ruangan`, `/pemesanan`) | Selaras dengan istilah SKPL dan tabel database |
| D-02 | Autentikasi JWT Bearer, password bcrypt, token berlaku 8 jam | Stack sudah tersedia, sederhana untuk MVP |
| D-03 | Logout menaikkan `token_version` pengguna | Logout benar-benar membatalkan token, bukan hanya menghapus token di browser |
| D-04 | Akses database memakai `pg` dan SQL parameterized, tanpa ORM | Menghindari dependensi baru dan SQL injection |
| D-05 | Status booking hanya `AKTIF` dan `DIBATALKAN` | Sesuai kebutuhan data SKPL; status "selesai" dihitung dari waktu |
| D-06 | Bentrok dihitung dengan interval setengah terbuka `[mulai, selesai)` | Booking 08:00–09:00 dan 09:00–10:00 tidak dianggap bentrok |
| D-07 | Dalam transaksi, kunci `(ruang_id, tanggal)` lalu kunci kuota per `user_id` untuk mahasiswa | Mencegah bentrok dan pelampauan kuota pada request paralel, termasuk untuk ruangan berbeda |
| D-08 | Ruang yang sudah punya riwayat booking tidak dihapus permanen | Menjaga integritas foreign key; admin diminta menonaktifkan ruang |
| D-09 | Kode booking berformat `SBRK-YYYYMMDD-XXXXXX` | Mudah dibaca, unik, dan cukup sebagai bukti internal prototipe |
| D-10 | Tidak ada pagination pada MVP | Dataset demo kecil; daftar diurutkan berdasarkan waktu |
| D-11 | Zona waktu server dan perbandingan waktu memakai `Asia/Jakarta` | Menghindari selisih pembatalan/validasi tanggal |
| D-12 | Error memakai `{ message, code, details? }` | Kompatibel dengan handler lama yang sudah memakai `message` |

---

## 5. Arsitektur dan Struktur Folder

### 5.1 Diagram arsitektur aplikasi web (WBS 1.3.1.2)

```mermaid
flowchart LR
  Client["Aplikasi web / curl"] -->|"REST JSON /api"| Routes
  subgraph API["Backend Node.js + Express"]
    Routes["Router dan middleware JWT / peran"] --> Controller
    Controller["Controller"] --> Service["Validasi dan aturan bisnis"]
    Service --> Repo{"Pilihan repository saat startup"}
    Repo -->|"dev / start"| SQL["Repository SQL dan pool pg"]
    Repo -->|"dev:dummy"| Memory["Akun, ruangan, pemesanan di memori"]
  end
  SQL -->|"SQL berparameter"| DB[("PostgreSQL / Supabase")]
  Seed["Data awal bersama"] --> Memory
  Seed --> Seeder["db:seed"] --> DB
```

Autentikasi ditangani oleh API dengan bcrypt dan JWT. Mode dummy membuat
secret JWT sementara dan langsung memuat data awal. Repository yang dipilih
saat startup digunakan bersama oleh autentikasi, katalog, dan pemesanan.

### 5.2 Struktur proyek

```text
backend/
├── db/
│   ├── migrations/        # pengguna, ruangan, pemesanan
│   ├── check.js
│   ├── seed.js
│   └── migrate.js
├── src/
│   ├── app.js
│   ├── server.js
│   ├── config/
│   │   ├── db.js
│   │   ├── env.js
│   │   ├── memory.js
│   │   ├── repositories.js
│   │   └── seedData.js
│   ├── middlewares/
│   │   ├── auth.js
│   │   ├── authorize.js
│   │   └── error.js
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── auth.controller.js
│   │   │   ├── auth.repository.js
│   │   │   ├── auth.routes.js
│   │   │   ├── auth.service.js
│   │   │   └── auth.validation.js
│   │   ├── ruangan/
│   │   │   ├── ruangan.controller.js
│   │   │   ├── ruangan.repository.js
│   │   │   ├── ruangan.routes.js
│   │   │   ├── ruangan.service.js
│   │   │   └── ruangan.validation.js
│   │   └── pemesanan/
│   │       ├── bentrok.js
│   │       ├── pemesanan.controller.js
│   │       ├── pemesanan.repository.js
│   │       ├── pemesanan.routes.js
│   │       ├── pemesanan.service.js
│   │       └── pemesanan.validation.js
│   ├── routes/
│   │   └── index.js
│   └── utils/
│       ├── ApiError.js
│       ├── asyncHandler.js
│       ├── bookingCode.js
│       ├── password.js
│       ├── time.js
│       └── token.js
├── tests/
│   ├── helpers/dummyApi.js
│   ├── integration/
│   │   ├── auth.test.js
│   │   ├── jadwal.test.js
│   │   ├── kuota.test.js
│   │   └── riwayat.test.js
│   └── unit/              # validasi, bentrok, kode booking, token, password
├── .env.example
└── package.json
```

Prinsip:

- Controller tidak menulis SQL.
- Service memiliki aturan bisnis dan batas transaksi.
- Repository hanya berisi query.
- Modul tidak saling mengimpor controller; komunikasi lewat service.
- Semua route bisnis didaftarkan di `src/routes/index.js`.

### 5.3 Flowchart pemesanan dan pembatalan (WBS 1.3.1.3)

```mermaid
flowchart TD
  Login["Login dengan akun lokal"] --> Pilih{"Tindakan"}
  Pilih -->|Pesan| Cari["Cari ruang dan periksa jadwal"]
  Cari --> Waktu{"Waktu mendatang, durasi positif dan maksimal 2 jam?"}
  Waktu -->|Tidak| Input["400: perbaiki input"]
  Waktu -->|Ya| Lock["Mulai transaksi dan kunci ruang + tanggal"]
  Lock --> Ruang{"Ruang ada dan aktif?"}
  Ruang -->|Tidak| TolakRuang["404: tidak ada atau 409: nonaktif"]
  Ruang -->|Ya| Bentrok{"Ada irisan dengan booking aktif?"}
  Bentrok -->|Ya| TolakWaktu["409: BOOKING_CONFLICT"]
  Bentrok -->|Tidak| Mahasiswa{"Akun mahasiswa?"}
  Mahasiswa -->|Ya| Kuota["Kunci akun dan hitung booking aktif"]
  Kuota --> Penuh{"Kuota penuh?"}
  Penuh -->|Ya| TolakKuota["409: BOOKING_QUOTA_EXCEEDED"]
  Penuh -->|Tidak| Simpan["Simpan booking aktif dengan kode unik"]
  Mahasiswa -->|Tidak| Simpan
  Simpan --> Berhasil["Commit lalu kirim konfirmasi 201"]
  Berhasil --> Riwayat["Riwayat milik akun yang login"]
  Pilih -->|Batalkan| Riwayat
  Riwayat --> Batal["Pilih booking dan kunci baris dalam transaksi"]
  Batal --> Pemilik{"Ada dan milik akun ini?"}
  Pemilik -->|Tidak| TolakAkses["404: tidak ada atau 403: bukan pemilik"]
  Pemilik -->|Ya| Aktif{"Aktif dan belum dimulai?"}
  Aktif -->|Tidak| TolakBatal["409: sudah batal atau sudah mulai"]
  Aktif -->|Ya| Ubah["Simpan DIBATALKAN dan waktu pembatalan"]
  Ubah --> Bebas["Commit: slot dan kuota kembali tersedia"]
```

Setiap penolakan di dalam transaksi PostgreSQL menyebabkan rollback. Mode dummy
menjalankan pemeriksaan dan perubahan secara berurutan dalam antrean tulis.
Pemeriksaan bentrok diulang saat membuat booking meskipun pencarian sebelumnya
menyatakan slot tersedia.

---

## 6. Skema Database

### 6.1 DDL

Ringkasan skema. Sumber untuk migrasi adalah tiga file SQL di [`db/migrations`](../db/migrations).

```sql
CREATE TABLE IF NOT EXISTS pengguna (
  user_id        BIGSERIAL PRIMARY KEY,
  username       VARCHAR(50)  NOT NULL UNIQUE,
  password_hash  TEXT         NOT NULL,
  nama           VARCHAR(100) NOT NULL,
  peran          VARCHAR(10)  NOT NULL CHECK (peran IN ('USER', 'ADMIN')),
  token_version  INTEGER      NOT NULL DEFAULT 0,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ruangan (
  ruang_id      BIGSERIAL PRIMARY KEY,
  kode_ruang    VARCHAR(20)  NOT NULL UNIQUE,
  nama_ruang    VARCHAR(100) NOT NULL,
  gedung        VARCHAR(100) NOT NULL,
  lantai        VARCHAR(20)  NOT NULL,
  kapasitas     INTEGER      NOT NULL CHECK (kapasitas > 0),
  fasilitas     TEXT[]       NOT NULL DEFAULT '{}',
  status_aktif  BOOLEAN      NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS pemesanan (
  booking_id    BIGSERIAL PRIMARY KEY,
  kode_booking  VARCHAR(24)  NOT NULL UNIQUE,
  user_id       BIGINT       NOT NULL REFERENCES pengguna(user_id),
  ruang_id      BIGINT       NOT NULL REFERENCES ruangan(ruang_id) ON DELETE RESTRICT,
  tanggal       DATE         NOT NULL,
  jam_mulai     TIME         NOT NULL,
  jam_selesai   TIME         NOT NULL,
  keperluan     VARCHAR(255) NOT NULL,
  status        VARCHAR(12)  NOT NULL DEFAULT 'AKTIF'
                               CHECK (status IN ('AKTIF', 'DIBATALKAN')),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  cancelled_at  TIMESTAMPTZ,
  CONSTRAINT cek_rentang_waktu
    CHECK (jam_selesai > jam_mulai),
  CONSTRAINT cek_durasi_maksimal
    CHECK (EXTRACT(EPOCH FROM (jam_selesai - jam_mulai)) <= 7200)
);

CREATE INDEX IF NOT EXISTS idx_pemesanan_aktif
  ON pemesanan (ruang_id, tanggal, jam_mulai, jam_selesai)
  WHERE status = 'AKTIF';

CREATE INDEX IF NOT EXISTS idx_pemesanan_pengguna
  ON pemesanan (user_id, tanggal DESC, jam_mulai DESC);

CREATE INDEX IF NOT EXISTS idx_ruangan_aktif
  ON ruangan (status_aktif);

CREATE INDEX IF NOT EXISTS idx_ruangan_fasilitas
  ON ruangan USING GIN (fasilitas);
```

Catatan:

- `tanggal DATE` + `jam_mulai/jam_selesai TIME` dipilih agar mudah dibaca dan sesuai SKPL.
- `TIME` tanpa zona waktu; seluruh aplikasi diset `TZ=Asia/Jakarta`.
- `EXTRACT(EPOCH FROM (time - time))` menghasilkan durasi dalam detik; 7200 detik = 2 jam.
- Foreign key `ON DELETE RESTRICT` mencegah ruang terhapus saat masih dirujuk booking.
- Index parsial `status = 'AKTIF'` mempercepat query bentrok dan ketersediaan.

### 6.2 Tabel Migrasi

```sql
CREATE TABLE IF NOT EXISTS schema_migrations (
  filename    VARCHAR(255) PRIMARY KEY,
  applied_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
```

Runner `db/migrate.js` membaca file `.sql` di `db/migrations` secara berurutan, melewati file yang sudah tercatat, dan menjalankan sisanya dalam transaksi.

### 6.3 Seeder

`db/seed.js` bersifat idempotent (`ON CONFLICT`):

- 3 akun uji: `admin_tu` (ADMIN), `sairi_mhs` dan `husaini_mhs` (USER). Nama akun mengikuti konfigurasi `SEED_*`.
- 8 ruangan dengan variasi gedung, lantai, kapasitas, dan fasilitas (`AC`, `Proyektor`, `Papan Tulis`, `Stopkontak`).
- PostgreSQL: 4 booking contoh pada 10–11 Desember 2026, dihubungkan dengan username mahasiswa dan kode ruang. Mode dummy memulai riwayat kosong.

Password seed disimpan sebagai hash bcrypt (cost default 10). Nilai `SEED_*` pada `.env` menggantikan akun contoh di [README](../README.md#akun-uji).

Verifikasi pada PostgreSQL 17: dua kali migrasi dan seeding pada database kosong
menghasilkan 3 akun, 8 ruang, dan 4 booking tanpa duplikasi, baik dengan username
bawaan maupun dengan dua NIM sebagai username mahasiswa.

---

## 7. Kontrak API

Semua endpoint bisnis memakai prefix `/api`. Endpoint selain login dan health memerlukan header:

```http
Authorization: Bearer <jwt>
```

Format sukses:

```json
{
  "data": {}
}
```

Format error:

```json
{
  "message": "Pesan yang dapat dibaca pengguna.",
  "code": "KODE_ERROR",
  "details": [
    { "field": "jam_selesai", "message": "Jam selesai harus setelah jam mulai." }
  ]
}
```

### 7.1 Autentikasi

#### `POST /api/auth/register` (ADMIN)

```json
{
  "nim": "23051204127",
  "nama": "Mahasiswa Baru",
  "password": "<password-uji>"
}
```

- Wajib token admin. Tanpa token → `401`; mahasiswa → `403`.
- Simpan NIM di `pengguna.username` yang unik, hash password dengan bcrypt, dan tetapkan peran `USER` di server.
- `201` mengembalikan `data` berisi `user_id`, `username`, `nama`, dan `peran`, tanpa token atau hash.
- Input salah → `400 VALIDATION_ERROR`; NIM sudah digunakan → `409 NIM_DUPLIKAT`.

#### `POST /api/auth/login`

Gunakan salah satu dari `nim` atau `username`, bersama `password`. Contoh:

```json
{
  "username": "sairi_mhs",
  "password": "<password-uji>"
}
```

Respons `200`:

```json
{
  "data": {
    "token": "<jwt>",
    "pengguna": {
      "user_id": 2,
      "username": "sairi_mhs",
      "nama": "Muhammad Gus Sairi",
      "peran": "USER"
    }
  }
}
```

Error:

| Status | Code | Kondisi |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Username/password kosong |
| 401 | `INVALID_CREDENTIALS` | Akun tidak ada atau password salah (pesan disamakan) |
| 429 | `TOO_MANY_ATTEMPTS` | Rate limit login (opsional) |

#### `POST /api/auth/logout`

- Wajib login.
- Menaikkan `token_version` pengguna sehingga token lama tidak berlaku.
- Respons `204 No Content`.

#### `GET /api/auth/me`

- Wajib login.
- Mengembalikan data pengguna tanpa `password_hash` dan `token_version`.

### 7.2 Katalog Ruangan

#### `GET /api/ruangan`

Query opsional:

| Parameter | Contoh | Keterangan |
|---|---|---|
| `q` | `lab` | Cari pada kode, nama, atau gedung |
| `kapasitas_min` | `30` | Kapasitas minimal |
| `fasilitas` | `AC,Proyektor` | Semua fasilitas harus tersedia (AND) |
| `termasuk_nonaktif` | `true` | Hanya admin; default `false` |

Respons `200`: daftar ruangan aktif, diurutkan `kode_ruang ASC`.

#### `GET /api/ruangan/tersedia`

Query wajib:

| Parameter | Format | Contoh |
|---|---|---|
| `tanggal` | `YYYY-MM-DD` | `2026-12-03` |
| `jam_mulai` | `HH:mm` | `08:00` |
| `jam_selesai` | `HH:mm` | `10:00` |

Query opsional: `kapasitas_min`, `fasilitas`, `q`.

Respons `200`:

```json
{
  "data": [
    {
      "ruang_id": 1,
      "kode_ruang": "GKB-101",
      "nama_ruang": "Ruang Kuliah 101",
      "gedung": "GKB",
      "lantai": "1",
      "kapasitas": 40,
      "fasilitas": ["AC", "Proyektor"],
      "status_aktif": true
    }
  ],
  "meta": {
    "tanggal": "2026-12-03",
    "jam_mulai": "08:00",
    "jam_selesai": "10:00",
    "total": 1
  }
}
```

Aturan validasi:

- Tanggal valid dan tidak lampau.
- `jam_selesai > jam_mulai`.
- Durasi ≤ 2 jam.
- Hanya ruangan `status_aktif = true`.
- Ruangan yang punya booking `AKTIF` overlap tidak ditampilkan.

#### `GET /api/ruangan/:id`

- Detail satu ruangan.
- Pengguna biasa hanya boleh melihat ruangan aktif; admin boleh melihat semua.
- `404 ROOM_NOT_FOUND` jika tidak ada.

#### `GET /api/ruangan/:id/jadwal?tanggal=YYYY-MM-DD`

Endpoint WBS 1.4.7.1. Tanggal wajib berupa tanggal kalender valid. Aturan akses
ruang sama dengan endpoint detail. Contoh respons:

```json
{
  "data": {
    "ruang_id": 1,
    "tanggal": "2026-12-03",
    "slot_terisi": [
      { "jam_mulai": "08:00", "jam_selesai": "10:00" }
    ]
  }
}
```

Tampilkan hanya slot dengan `status_tampil = AKTIF` dari seluruh pemesan pada
ruang dan tanggal tersebut. Urutkan berdasarkan jam mulai. Slot kosong menghasilkan
`[]`. Jangan tampilkan identitas, kode booking, atau keperluan.

#### `POST /api/ruangan` (ADMIN)

Request:

```json
{
  "kode_ruang": "GKB-101",
  "nama_ruang": "Ruang Kuliah 101",
  "gedung": "GKB",
  "lantai": "1",
  "kapasitas": 40,
  "fasilitas": ["AC", "Proyektor"]
}
```

Respons `201`. Kode ruang duplikat → `409 KODE_RUANG_DUPLIKAT`.

#### `PATCH /api/ruangan/:id` (ADMIN)

- Field boleh sebagian.
- `status_aktif: false` menonaktifkan ruangan.
- Menonaktifkan ruangan tidak membatalkan booking aktif yang sudah ada, tetapi ruangan tidak muncul di katalog dan tidak bisa dipesan lagi.
- `404 ROOM_NOT_FOUND`.

#### `DELETE /api/ruangan/:id` (ADMIN)

- Jika belum pernah dipakai booking: hapus permanen, `200`.
- Jika sudah dirujuk booking: **tolak** `409 ROOM_HAS_BOOKINGS` dengan pesan agar admin menonaktifkan ruangan (`PATCH status_aktif=false`).
- Ini menerapkan alur alternatif UC-07 dan aturan data nomor 7.

### 7.3 Pemesanan

#### `POST /api/pemesanan`

Request:

```json
{
  "ruang_id": 1,
  "tanggal": "2026-12-03",
  "jam_mulai": "08:00",
  "jam_selesai": "10:00",
  "keperluan": "Belajar kelompok mata kuliah Basis Data"
}
```

Respons `201`:

```json
{
  "data": {
    "booking_id": 10,
    "kode_booking": "SBRK-20261203-A7K2Q9",
    "ruang_id": 1,
    "kode_ruang": "GKB-101",
    "nama_ruang": "Ruang Kuliah 101",
    "tanggal": "2026-12-03",
    "jam_mulai": "08:00",
    "jam_selesai": "10:00",
    "keperluan": "Belajar kelompok mata kuliah Basis Data",
    "status": "AKTIF",
    "created_at": "2026-12-02T10:00:00.000Z"
  }
}
```

Error:

| Status | Code | Kondisi |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Field tidak lengkap/tidak valid, tanggal lampau, durasi > 2 jam |
| 401 | `UNAUTHORIZED` | Token tidak ada/kedaluwarsa |
| 404 | `ROOM_NOT_FOUND` | Ruangan tidak ada |
| 409 | `ROOM_INACTIVE` | Ruangan dinonaktifkan |
| 409 | `BOOKING_CONFLICT` | Ada booking aktif yang overlap |
| 409 | `BOOKING_QUOTA_EXCEEDED` | Kuota booking aktif mahasiswa sudah penuh |

#### `GET /api/pemesanan`

Mengambil booking milik pengguna login saja.

Query opsional:

| Parameter | Nilai | Keterangan |
|---|---|---|
| `status` | `semua` (default), `aktif`, `selesai`, `dibatalkan` | `selesai` dihitung dari `tanggal + jam_selesai < now` |
| `dari` | `YYYY-MM-DD` | Filter tanggal awal |
| `sampai` | `YYYY-MM-DD` | Filter tanggal akhir |

Data diurutkan `tanggal DESC, jam_mulai DESC`, menyertakan ringkasan ruangan.

#### `GET /api/pemesanan/:id`

- Hanya pemilik booking.
- Booking milik pengguna lain → `404 BOOKING_NOT_FOUND` (tidak membocorkan keberadaan data).

#### `PATCH /api/pemesanan/:id/batal`

Tanpa body. Respons `200`:

```json
{
  "data": {
    "booking_id": 10,
    "kode_booking": "SBRK-20261203-A7K2Q9",
    "status": "DIBATALKAN",
    "cancelled_at": "2026-12-02T10:05:00.000Z"
  }
}
```

Aturan:

- Hanya pemilik booking.
- Hanya booking berstatus `AKTIF`.
- Hanya jika `tanggal + jam_mulai > now` (belum dimulai).
- Setelah dibatalkan, slot otomatis tersedia karena semua query ketersediaan hanya menghitung `AKTIF`.
- Pembatalan bersifat idempotent dari sudut pandang keamanan: request kedua tidak mengubah data dan mengembalikan `409 BOOKING_NOT_ACTIVE`.

Error:

| Status | Code | Kondisi |
|---|---|---|
| 403 | `FORBIDDEN` | Booking ada tetapi bukan milik pengguna |
| 404 | `BOOKING_NOT_FOUND` | Booking tidak ada |
| 409 | `BOOKING_ALREADY_STARTED` | Waktu mulai sudah lewat |
| 409 | `BOOKING_NOT_ACTIVE` | Sudah dibatalkan |

### 7.4 Ringkasan Endpoint

| Method | Path | Auth | Role |
|---|---|---|---|
| POST | `/api/auth/login` | Tidak | — |
| POST | `/api/auth/register` | Ya | ADMIN |
| POST | `/api/auth/logout` | Ya | USER/ADMIN |
| GET | `/api/auth/me` | Ya | USER/ADMIN |
| GET | `/api/ruangan` | Ya | USER/ADMIN |
| GET | `/api/ruangan/tersedia` | Ya | USER/ADMIN |
| GET | `/api/ruangan/:id` | Ya | USER/ADMIN |
| GET | `/api/ruangan/:id/jadwal` | Ya | USER/ADMIN |
| POST | `/api/ruangan` | Ya | ADMIN |
| PATCH | `/api/ruangan/:id` | Ya | ADMIN |
| DELETE | `/api/ruangan/:id` | Ya | ADMIN |
| GET | `/api/pemesanan` | Ya | USER/ADMIN |
| GET | `/api/pemesanan/:id` | Ya | Pemilik |
| POST | `/api/pemesanan` | Ya | USER/ADMIN |
| PATCH | `/api/pemesanan/:id/batal` | Ya | Pemilik |

Admin dapat mengelola ruang dan mendaftarkan mahasiswa, tetapi tidak dapat melihat detail atau membatalkan booking milik pengguna lain.

---

## 8. Logika Inti

### 8.1 Autentikasi

1. Validasi NIM jika diberikan; cari pengguna berdasarkan `username` (NIM untuk mahasiswa baru).
2. Jika tidak ada, tetap jalankan perbandingan bcrypt terhadap hash dummy, lalu kembalikan `401` generik.
3. Bandingkan password dengan `bcrypt.compare`.
4. Buat JWT:

```js
{
  sub: String(user.user_id),
  peran: user.peran,
  tv: user.token_version,
  iat: Math.floor(Date.now() / 1000),
  exp: Math.floor(Date.now() / 1000) + 8 * 60 * 60
}
```

5. Middleware `auth`:
   - Ambil `Authorization: Bearer <token>`.
   - Verifikasi signature dan expiry.
   - Ambil pengguna dari database.
   - Tolak jika pengguna tidak ada atau `tv` token ≠ `token_version` pengguna.
   - Lampirkan `req.user = { user_id, username, nama, peran }`.

6. Logout:
   - `UPDATE pengguna SET token_version = token_version + 1 WHERE user_id = $1`.
   - Token lama otomatis gagal di middleware.
   - Konsekuensi: logout membatalkan semua sesi pengguna tersebut. Untuk MVP ini dapat diterima dan lebih aman daripada sekadar menghapus token di browser.

7. Middleware `authorize('ADMIN')` dipasang pada registrasi mahasiswa dan seluruh route mutasi ruangan.

### 8.2 Ketersediaan Ruangan

Query inti:

```sql
SELECT r.*
FROM ruangan r
WHERE r.status_aktif = true
  AND ($1::text IS NULL OR r.kode_ruang ILIKE '%' || $1 || '%'
       OR r.nama_ruang ILIKE '%' || $1 || '%'
       OR r.gedung ILIKE '%' || $1 || '%')
  AND r.kapasitas >= $2
  AND ($3::text[] IS NULL OR r.fasilitas @> $3::text[])
  AND NOT EXISTS (
    SELECT 1
    FROM pemesanan p
    WHERE p.ruang_id = r.ruang_id
      AND p.tanggal = $4::date
      AND p.status = 'AKTIF'
      AND p.jam_mulai < $6::time
      AND p.jam_selesai > $5::time
  )
ORDER BY r.kode_ruang;
```

Parameter:

- `$1` = `q` atau `NULL`
- `$2` = `kapasitas_min` (default 0)
- `$3` = array fasilitas atau `NULL`
- `$4` = tanggal
- `$5` = jam mulai baru
- `$6` = jam selesai baru

Rumus overlap:

```text
bentrok = (jam_mulai_lama < jam_selesai_baru)
       AND (jam_selesai_lama > jam_mulai_baru)
```

Rumus ini sudah menangani:

- overlap di awal,
- overlap di akhir,
- rentang yang tertelan,
- rentang yang sama persis,
- dan menganggap jam yang bersentuhan (`09:00`) tidak bentrok.

### 8.3 Membuat Pemesanan (Anti-Double-Booking)

Pseudocode service:

```text
validate input (field, tanggal, jam, durasi <= 2 jam, tanggal tidak lampau)
BEGIN

  -- Kunci per ruangan + tanggal. Request lain pada kunci yang sama menunggu.
  SELECT pg_advisory_xact_lock($ruang_id::int, to_char($tanggal, 'YYYYMMDD')::int)

  SELECT ... FROM ruangan WHERE ruang_id = $ruang_id FOR SHARE
  IF tidak ada       -> ROLLBACK, 404 ROOM_NOT_FOUND
  IF status_aktif=false -> ROLLBACK, 409 ROOM_INACTIVE

  SELECT 1 FROM pemesanan
  WHERE ruang_id = $ruang_id
    AND tanggal = $tanggal
    AND status = 'AKTIF'
    AND jam_mulai < $jam_selesai
    AND jam_selesai > $jam_mulai
  LIMIT 1
  IF ada -> ROLLBACK, 409 BOOKING_CONFLICT

  IF peran = USER:
    Kunci kuota akun sampai akhir transaksi
    Hitung booking milik akun dengan status_tampil AKTIF di semua tanggal dan ruangan
    IF jumlah >= MAX_ACTIVE_BOOKINGS -> ROLLBACK, 409 BOOKING_QUOTA_EXCEEDED

  kode_booking = generateBookingCode(tanggal)
  INSERT INTO pemesanan (...) VALUES (...)
  COMMIT
  return data booking + ringkasan ruangan
```

Detail penting:

- `pg_advisory_xact_lock` otomatis dilepas saat commit/rollback.
- Kunci kuota memakai `pg_advisory_xact_lock(user_id::bigint)`, terpisah dari kunci ruang yang memakai dua integer. Hitung kuota dalam query berikutnya setelah kunci didapat. Mode dummy memakai antrean tulis yang sama dengan pemeriksaan bentrok.
- `MAX_ACTIVE_BOOKINGS` harus berupa bilangan bulat positif. Booking yang dibatalkan atau selesai tidak mengurangi kuota. Admin tidak dikenai kuota mahasiswa.
- Jika `INSERT` kena unique violation karena kode booking kebetulan sama, ulangi generate maksimal 3 kali di dalam transaksi baru.
- Jangan mengandalkan pengecekan `SELECT` saja tanpa lock; dua request dapat lolos pengecekan secara bersamaan.
- Penguatan opsional: pasang exclusion constraint PostgreSQL dengan `btree_gist` sebagai pertahanan lapis kedua. Ini ditunda karena bergantung pada izin ekstensi di server hosting.

### 8.4 Riwayat dan Status Turunan

Status yang disimpan hanya `AKTIF` atau `DIBATALKAN`. Untuk tampilan:

```text
DIBATALKAN  -> status = 'DIBATALKAN'
SELESAI     -> status = 'AKTIF' AND (tanggal + jam_selesai) < now()
AKTIF       -> status = 'AKTIF' AND (tanggal + jam_selesai) >= now()
```

Dengan demikian tidak perlu scheduler/background worker (yang memang out of scope).

### 8.5 Pembatalan dan Pelepasan Slot

Pseudocode:

```text
BEGIN

  SELECT * FROM pemesanan WHERE booking_id = $id FOR UPDATE
  IF tidak ada                  -> ROLLBACK, 404 BOOKING_NOT_FOUND
  IF user_id != req.user.id     -> ROLLBACK, 403 FORBIDDEN
  IF status != 'AKTIF'          -> ROLLBACK, 409 BOOKING_NOT_ACTIVE
  IF (tanggal + jam_mulai) <= now() AT TIME ZONE 'Asia/Jakarta'
                                -> ROLLBACK, 409 BOOKING_ALREADY_STARTED

  UPDATE pemesanan
  SET status = 'DIBATALKAN', cancelled_at = now()
  WHERE booking_id = $id
  RETURNING ...

COMMIT
```

Slot otomatis terbuka karena query ketersediaan dan query bentrok hanya memeriksa `status = 'AKTIF'`. Tidak perlu menghapus baris atau memperbarui tabel lain.

### 8.6 Kode Booking

Format:

```text
SBRK-YYYYMMDD-XXXXXX
```

- `YYYYMMDD` = tanggal pemakaian.
- `XXXXXX` = 6 karakter acak dari alfabet `A-Z2-9` (hindari karakter mirip seperti `0/O`, `1/I`).
- Panjang total 20 karakter, di bawah batas kolom 24.
- Wajib `UNIQUE`; retry jika bentrok.
- Kode booking bukan pengganti autentikasi; hanya bukti pencatatan internal prototipe.

---

## 9. Validasi dan Keamanan

### 9.1 Aturan Validasi

| Field | Aturan |
|---|---|
| `username` | Wajib saat login tanpa `nim`, 3–50 karakter, tanpa spasi |
| `nim` | Teks 11 digit, termasuk nol di depan; wajib saat registrasi, alternatif `username` saat login |
| `nama` | Teks 1–100 karakter setelah trim saat registrasi |
| `password` | Wajib, 6–72 karakter |
| `kode_ruang` | Wajib, 1–20 karakter, unik, uppercase disarankan |
| `nama_ruang` | Wajib, 1–100 karakter |
| `gedung` | Wajib, 1–100 karakter |
| `lantai` | Wajib, 1–20 karakter |
| `kapasitas` | Integer > 0 |
| `fasilitas` | Array string; boleh kosong; maksimal 20 item; tiap item 1–50 karakter |
| `ruang_id` | Integer > 0, ruangan harus ada dan aktif |
| `tanggal` | Format `YYYY-MM-DD`, valid, tidak lampau |
| `jam_mulai` / `jam_selesai` | Format `HH:mm` atau `HH:mm:ss`, valid |
| `jam_selesai` | Harus > `jam_mulai` |
| Durasi | Maksimal 120 menit |
| `keperluan` | Wajib, 5–255 karakter, trim spasi |
| `status_aktif` | Boolean |

Validasi dilakukan di dua lapis:

1. **Aplikasi:** pesan ramah dan `400 VALIDATION_ERROR`.
2. **Database:** `CHECK`, `UNIQUE`, dan foreign key sebagai pengaman terakhir.

### 9.2 Keamanan

- Password di-hash bcrypt cost 10; tidak pernah dikembalikan di respons.
- Mode PostgreSQL wajib memiliki `JWT_SECRET` minimal 32 karakter; mode dummy membuat secret acak saat startup.
- Token kedaluwarsa dalam 8 jam.
- Logout menaikkan `token_version`.
- Route admin dilindungi `auth` + `authorize('ADMIN')`.
- Query selalu parameterized; tidak ada string SQL dari input pengguna.
- Pesan login gagal disamakan untuk username tidak ada dan password salah.
- `cors` hanya mengizinkan origin dari `FRONTEND_URL`; parsing harus aman jika env kosong.
- Body JSON dibatasi (misalnya `express.json({ limit: '100kb' })`).
- Error 500 tidak menampilkan stack trace ke client; detail hanya di log server.
- Rate limit login (misalnya 10 percobaan/menit/IP) direkomendasikan jika waktu memungkinkan; bukan penghalang MVP.
- `.env` tetap di `.gitignore`; `.env.example` hanya berisi placeholder.

### 9.3 Format Error dan Middleware

- `ApiError` menyimpan `status`, `code`, `message`, dan `details`.
- `asyncHandler` membungkus controller async (Express 5 sudah menangani promise, tetapi wrapper menjaga konsistensi).
- Global error handler:
  - `ApiError` → status dan payload sesuai.
  - `SyntaxError` dari body JSON → `400 INVALID_JSON`.
  - Error PostgreSQL `23505` → `409 DUPLICATE_DATA` dengan pesan yang dipetakan.
  - Error lain → `500 INTERNAL_ERROR`.
- Setiap request diberi `request_id` sederhana di log (opsional) agar mudah dilacak saat demo.

---

## 10. Tahapan Implementasi

Estimasi 8 hari kerja untuk satu backend developer. Urutan ini meminimalkan blocking antar pekerjaan.

| Fase | Estimasi | Pekerjaan | Output |
|---|---:|---|---|
| 0. Fondasi | 0,5 hari | `config/env.js`, validasi env, `ApiError`, `asyncHandler`, error handler, struktur modul, script npm | Aplikasi tetap berjalan, fondasi siap |
| 1. Database | 1 hari | `001_init.sql`, `migrate.js`, `seed.js`, index, data dummy | Skema dan data uji siap |
| 2. Autentikasi | 1 hari | Login, logout, me, middleware auth/role, bcrypt, JWT | FR-01, AC-01 |
| 3. Katalog | 1 hari | List/detail ruangan, filter, CRUD admin, soft deactivate | FR-02, FR-09, AC-08 |
| 4. Ketersediaan | 0,5 hari | Query available, validasi tanggal/jam, filter fasilitas | FR-03, AC-02 |
| 5. Pemesanan | 1,5 hari | Create booking, kode booking, transaksi, advisory lock, conflict engine | FR-04/05/06, AC-03/04/05 |
| 6. Riwayat & pembatalan | 1 hari | List/detail riwayat, filter status turunan, cancel + release slot | FR-07/08, AC-06/07 |
| 7. Pengujian & hardening | 1,5 hari | Unit test, integration test, concurrency test, perbaikan bug | Test hijau |
| 8. Dokumentasi | 0,5 hari | README API, contoh curl, `.env.example`, catatan demo | Serah terima backend |

Milestone:

- **M1 — Fondasi siap:** aplikasi bisa start, migrasi dan seed berhasil.
- **M2 — Auth selesai:** login/logout/me dan guard role teruji.
- **M3 — Katalog selesai:** list, detail, filter, CRUD admin teruji.
- **M4 — Booking selesai:** create booking, conflict, dan concurrency test lulus.
- **M5 — Reservasi selesai:** riwayat dan pembatalan melepaskan slot.
- **M6 — Siap integrasi:** kontrak API stabil dan dokumentasi tersedia.

Urutan dependensi:

```text
Fondasi -> Database -> Auth -> Katalog -> Ketersediaan -> Pemesanan -> Riwayat/Pembatalan -> Test -> Dokumentasi
```

Pemesanan tidak boleh dimulai sebelum auth dan katalog stabil karena membutuhkan `user_id` dan validasi ruangan.

---

## 11. Rencana Pengujian

### 11.1 Unit Test Deteksi Bentrok

File: `tests/unit/bentrok.test.js`

| Skenario | Kasus | Harapan |
|---|---|---|
| Tidak overlap | 08:00–09:00 vs 09:00–10:00 | Tidak bentrok |
| Overlap awal | 08:00–10:00 vs 09:00–11:00 | Bentrok |
| Overlap akhir | 09:00–11:00 vs 08:00–10:00 | Bentrok |
| Tertelan | 08:00–12:00 vs 09:00–10:00 | Bentrok |
| Sama persis | 08:00–10:00 vs 08:00–10:00 | Bentrok |
| Berbeda ruang | 08:00–10:00 vs 08:00–10:00, ruang lain | Tidak bentrok |
| Berbeda tanggal | rentang sama, tanggal lain | Tidak bentrok |
| Booking dibatalkan | overlap tetapi status `DIBATALKAN` | Tidak bentrok |
| Durasi 2 jam | 08:00–10:00 | Valid |
| Durasi > 2 jam | 08:00–10:01 | Ditolak |
| Selesai = mulai | 08:00–08:00 | Ditolak |
| Selesai < mulai | 10:00–09:00 | Ditolak |
| Tanggal lampau | kemarin | Ditolak |
| Zona waktu | pembatalan tepat sebelum/dimulai | Sesuai `Asia/Jakarta` |

### 11.2 Integration Test

`npm test` menjalankan unit test dan tes HTTP mode dummy dengan `node:test`
dan `fetch` pada port lokal sementara. Tes HTTP memeriksa kontrak API dan
aturan bisnis. Pengujian transaksi SQL berikut masih memerlukan PostgreSQL
uji terpisah dengan skema dan data yang diinisialisasi ulang sebelum tiap suite:

| Suite | Kasus |
|---|---|
| `auth.test.js` | Login benar, password salah, user tidak ada, field kosong, akses tanpa token, token invalid, logout membuat token lama ditolak, user biasa gagal akses admin |
| `ruangan.test.js` | List aktif, filter kapasitas/fasilitas, detail, admin CRUD, user biasa ditolak, kode duplikat, hapus ruang berriwayat ditolak |
| `pemesanan.test.js` | Create valid, tanggal lampau, durasi > 2 jam, ruang nonaktif, bentrok, booking berurutan, riwayat hanya milik sendiri, detail milik orang lain 404, cancel sukses, cancel setelah mulai ditolak, cancel dua kali, slot bisa dipesan ulang setelah cancel |
| `ketersediaan.test.js` | Ruangan dengan booking overlap tidak muncul, booking yang dibatalkan tidak menyembunyikan ruangan, filter fasilitas digabung dengan ketersediaan |
| `concurrency.test.js` | Dua request `POST /api/pemesanan` paralel untuk ruang/tanggal/jam sama: tepat satu `201`, satu `409`; database hanya berisi satu booking `AKTIF` |

Tambahan untuk WBS (uji HTTP mode dummy, ulangi pada PostgreSQL uji saat tersedia):

- `1.4.3.1` / `1.4.3.3`: registrasi dibatasi ke admin, NIM tidak valid dan duplikat ditolak, akun baru bisa login tanpa membocorkan hash.
- `1.4.5.3`: saat tersisa satu kuota, dua permintaan paralel untuk ruang berbeda hanya boleh menghasilkan satu booking. Pembatalan dan waktu selesai membebaskan kuota.
- `1.4.7.1`: periksa tanggal, urutan slot, privasi, ruang nonaktif, dan hilangnya slot setelah pembatalan.
- `1.4.8.1`: riwayat hanya milik akun yang login; verifikasi filter tanggal dan status aktif, selesai, dan dibatalkan.

### 11.3 Pemetaan Acceptance Criteria

| AC | Verifikasi |
|---|---|
| AC-01 Login valid/tidak valid | `auth.test.js` |
| AC-02 Ketersediaan | `ketersediaan.test.js` |
| AC-03 Booking berhasil | `pemesanan.test.js` create valid |
| AC-04 Booking bentrok | konflik + concurrency test |
| AC-05 Batas waktu | durasi, urutan jam, tanggal lampau |
| AC-06 Riwayat | hanya booking milik user login |
| AC-07 Pembatalan | status berubah dan slot bisa dipesan ulang |
| AC-08 CRUD ruang | `ruangan.test.js` admin |

### 11.4 Uji Manual/Demo

Skenario end-to-end yang ditunjukkan saat presentasi:

1. Login mahasiswa.
2. Lihat katalog dan cari ruangan untuk tanggal besok, 08:00–10:00.
3. Buat booking pada ruangan yang tersedia.
4. Catat kode booking.
5. Coba buat booking kedua pada slot yang sama → ditolak.
6. Buka riwayat → booking muncul dengan status AKTIF.
7. Batalkan booking → status DIBATALKAN.
8. Cari ketersediaan slot yang sama → ruangan muncul kembali.
9. Login admin → tambah/ubah/nonaktifkan ruangan.
10. Login mahasiswa lagi → perubahan katalog terlihat.

---

## 12. Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Race condition dua booking bersamaan | Double-booking | Advisory lock per ruang+tanggal, transaksi, integration concurrency test |
| Perbedaan zona waktu | Booking dianggap belum/sudah mulai secara salah | Set `TZ=Asia/Jakarta`, perbandingan eksplisit `AT TIME ZONE 'Asia/Jakarta'`, unit test batas waktu |
| Token logout masih valid | Sesi tidak benar-benar berakhir | `token_version` dinaikkan saat logout, middleware memeriksa versi |
| Ruangan dihapus padahal punya riwayat | FK error / data hilang | `ON DELETE RESTRICT`, tolak hard delete, gunakan nonaktifkan |
| Kode booking bentrok | Insert gagal | Unique index + retry generate maksimal 3 kali |
| Input tanggal/jam tidak konsisten | Query salah / error 500 | Validasi terpusat sebelum service, format ISO yang ketat |
| Frontend menebak kontrak API | Integrasi terlambat | Dokumen kontrak ini menjadi acuan; sertakan contoh request/response dan status code |
| Scope creep dari Gantt (dashboard, real-time, registrasi) | Waktu habis | Tegaskan out of scope SKPL; daftar fitur tambahan sebagai backlog |
| Tanggal booking contoh sudah lewat | Slot demo tidak muncul | Gunakan data contoh untuk riwayat dan buat booking baru pada tanggal mendatang untuk demo jadwal |
| Admin menonaktifkan ruang yang masih dibooking | Booking aktif kehilangan ruang | Nonaktifkan hanya memblokir booking baru; booking aktif tetap dapat dilihat/dibatalkan |

---

## 13. Definition of Done

Backend dinyatakan selesai untuk fase MVP jika:

- [ ] `npm run dev` berjalan tanpa error dan env tervalidasi.
- [x] `npm run db:migrate` dan `npm run db:seed` idempotent serta berhasil pada database kosong.
- [ ] Login/logout/me berfungsi dan token lama ditolak setelah logout.
- [ ] Route admin menolak user biasa; registrasi mahasiswa dan login dengan NIM teruji.
- [ ] Katalog, filter kapasitas/fasilitas, dan CRUD ruang berfungsi.
- [ ] Pencarian ketersediaan memakai data booking `AKTIF`.
- [ ] Pemesanan valid menghasilkan kode booking unik.
- [x] Pemesanan bentrok ditolak dengan `409 BOOKING_CONFLICT`.
- [x] Dua request paralel pada slot sama hanya menghasilkan satu booking.
- [ ] Kuota per mahasiswa berlaku juga saat memesan dua ruang berbeda secara bersamaan.
- [ ] Jadwal keterisian per ruang dan tanggal menyembunyikan data pemesan.
- [ ] Riwayat hanya menampilkan booking milik pengguna login.
- [ ] Pembatalan hanya oleh pemilik, hanya sebelum mulai, dan slot langsung tersedia kembali.
- [ ] Unit test deteksi bentrok dan integration test utama lulus.
- [ ] Dokumentasi endpoint dan contoh `curl` tersedia.
- [ ] Tidak ada password, token, atau secret yang ter-commit.
- [ ] Seluruh AC-01 s.d. AC-08 terverifikasi.

---

## 14. Peta Keterlacakan ke WBS

| WBS | Aktivitas | Bagian rencana |
|---|---|---|
| 1.3.1.1 | Teknologi dan tech stack | §4, README |
| 1.3.1.2 | Diagram arsitektur aplikasi | §5 |
| 1.3.1.3 | Flowchart proses bisnis | §5, §8 |
| 1.4.1.1 | Repositori Git dan strategi branch | §14.1 |
| 1.4.1.2 | Konfigurasi environment lokal | §9.2, README |
| 1.4.1.3 | Struktur proyek dan boilerplate | §5 |
| 1.4.3.1 | API registrasi dan login mahasiswa | §7.1, §8.1 |
| 1.4.3.2 | Manajemen sesi & hashing password | §8.1, §9.2 |
| 1.4.3.3 | Validasi NIM dan middleware autentikasi | §9, §7.4 |
| 1.4.4.1 | API katalog data ruangan | §7.2, §8.2 |
| 1.4.4.2 | Endpoint filter & pencarian ruangan | §7.2, §8.2 |
| 1.4.5.1 | API pengajuan booking instan | §7.3, §8.3 |
| 1.4.5.2 | Core engine anti-double-booking | §8.3, §11.1 |
| 1.4.5.3 | Validasi aturan durasi/kuota | §9.1, §3.3, §8.3 |
| 1.4.6.1 | API pembatalan reservasi | §7.3, §8.5 |
| 1.4.6.2 | Logika pelepasan slot | §8.5 |
| 1.4.7.1 | API jadwal keterisian ruangan | §7.2, §11.2 |
| 1.4.8.1 | API riwayat pemesanan | §7.3, §8.4 |
| 1.5.2 | Unit testing | §11 |
| 1.5.2.1 | Unit test deteksi bentrok | §11.1 |
| 1.5.2.2 | Unit test kuota & pembatalan | §11.1, §11.2 |
| 1.5.3.2 | Simulasi pemesanan bersamaan | §11.2 concurrency test |
| 1.6.1.1 | Konfigurasi hosting dan basis data cloud | §14.1 |
| 1.6.1.2 | Deployment aplikasi dan inisialisasi data | §14.1 |
| 1.6.2.2 | Dokumentasi teknis & API | §7, §13 |

### 14.1 Kolaborasi dan rilis

- **Git:** usulan alur `feature/*` → `develop` → `main` melalui pull request, satu perubahan fungsional per commit. Jalankan `npm test` sebelum integrasi.
- **Hosting:** setelah tim database menyediakan PostgreSQL, konfigurasi layanan Node.js dengan direktori kerja `backend`, `NODE_ENV=production`, URL frontend, koneksi database dan secret JWT dari environment hosting.
- **Rilis:** instal dengan `npm ci`, jalankan `npm run db:check` dan `npm run db:migrate`. Inisialisasi data uji pada lingkungan demo dengan `npm run db:seed`, jalankan `npm start`, lalu verifikasi health, login, katalog, dan pemesanan bersama QA.

---

## 15. Backlog Setelah MVP

Jika waktu tersisa atau dosen meminta tambahan:

1. Rate limit login dan audit log aktivitas admin.
2. Exclusion constraint PostgreSQL sebagai pengaman bentrok tingkat database.
3. Pagination dan pencarian lanjutan pada katalog.
4. Jadwal lintas ruangan untuk tampilan kalender mingguan.
5. Halaman admin untuk melihat seluruh booking (perubahan scope dari SKPL).
6. Swagger/OpenAPI untuk dokumentasi otomatis.

Fitur-fitur out of scope SKPL (SSO, approval, QR, check-in, auto-release, relokasi, WebSocket) tidak dimasukkan ke backlog MVP.
