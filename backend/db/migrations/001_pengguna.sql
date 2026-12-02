CREATE TABLE IF NOT EXISTS pengguna (
  user_id        BIGSERIAL PRIMARY KEY,
  username       VARCHAR(50)  NOT NULL UNIQUE,
  password_hash  TEXT         NOT NULL,
  nama           VARCHAR(100) NOT NULL,
  peran          VARCHAR(10)  NOT NULL CHECK (peran IN ('USER', 'ADMIN')),
  token_version  INTEGER      NOT NULL DEFAULT 0,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);
