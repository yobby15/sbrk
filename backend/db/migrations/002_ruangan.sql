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

CREATE INDEX IF NOT EXISTS idx_ruangan_aktif
  ON ruangan (status_aktif);

CREATE INDEX IF NOT EXISTS idx_ruangan_fasilitas
  ON ruangan USING GIN (fasilitas);
