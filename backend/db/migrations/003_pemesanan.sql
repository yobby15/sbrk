CREATE TABLE IF NOT EXISTS pemesanan (
  booking_id    BIGSERIAL PRIMARY KEY,
  kode_booking  VARCHAR(24)  NOT NULL UNIQUE,
  user_id       BIGINT       NOT NULL REFERENCES pengguna(user_id) ON DELETE RESTRICT,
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
