import { query } from '../../config/db.js';
import { ApiError } from '../../utils/ApiError.js';
import { verifyPassword } from '../../utils/password.js';
import { createAccessToken } from '../../utils/token.js';

// Hash valid untuk menyamakan waktu respons saat username tidak ditemukan.
const DUMMY_PASSWORD_HASH = '$2b$10$Mb9yUVQB0AuJtaVMl/E1Qeyj8/McXotWJ/j.G/PC1ZdY42HwQjbAa';

export function toPublicUser(user) {
  return {
    user_id: user.user_id,
    username: user.username,
    nama: user.nama,
    peran: user.peran,
  };
}

export async function login({ username, password }) {
  const { rows } = await query(
    `SELECT user_id, username, password_hash, nama, peran, token_version
     FROM pengguna
     WHERE username = $1`,
    [username],
  );
  const user = rows[0];

  // Tetap jalankan bcrypt.compare agar waktu respons tidak membocorkan
  // apakah username terdaftar atau tidak.
  const passwordMatches = await verifyPassword(
    password,
    user?.password_hash ?? DUMMY_PASSWORD_HASH,
  );

  if (!user || !passwordMatches) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Username atau password salah.');
  }

  return {
    token: createAccessToken(user),
    pengguna: toPublicUser(user),
  };
}

export async function logout(userId) {
  const { rowCount } = await query(
    'UPDATE pengguna SET token_version = token_version + 1 WHERE user_id = $1',
    [userId],
  );

  if (!rowCount) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Sesi tidak valid atau sudah berakhir.');
  }
}

export async function getProfile(userId) {
  const { rows } = await query(
    `SELECT user_id, username, nama, peran
     FROM pengguna
     WHERE user_id = $1`,
    [userId],
  );

  if (!rows[0]) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Sesi tidak valid atau sudah berakhir.');
  }

  return toPublicUser(rows[0]);
}
