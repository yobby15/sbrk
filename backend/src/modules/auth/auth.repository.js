import { query } from '../../config/db.js';

export async function findByUsername(username) {
  const { rows } = await query(
    `SELECT user_id, username, password_hash, nama, peran, token_version
     FROM pengguna
     WHERE username = $1`,
    [username],
  );
  return rows[0];
}

export async function findById(userId) {
  const { rows } = await query(
    `SELECT user_id, username, nama, peran, token_version
     FROM pengguna
     WHERE user_id = $1`,
    [userId],
  );
  return rows[0];
}

export async function invalidateTokens(userId) {
  const { rowCount } = await query(
    'UPDATE pengguna SET token_version = token_version + 1 WHERE user_id = $1',
    [userId],
  );
  return rowCount > 0;
}
