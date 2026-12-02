import { query } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import { verifyAccessToken } from '../utils/token.js';

function unauthorized(message = 'Sesi tidak valid atau sudah berakhir.') {
  return new ApiError(401, 'UNAUTHORIZED', message);
}

export async function authenticate(req, _res, next) {
  try {
    const header = req.get('authorization') || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw unauthorized('Token autentikasi wajib disertakan.');
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      throw unauthorized();
    }

    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw unauthorized();
    }

    const { rows } = await query(
      `SELECT user_id, username, nama, peran, token_version
       FROM pengguna
       WHERE user_id = $1`,
      [userId],
    );
    const user = rows[0];

    if (!user || user.token_version !== payload.tv) {
      throw unauthorized();
    }

    req.user = {
      user_id: user.user_id,
      username: user.username,
      nama: user.nama,
      peran: user.peran,
    };

    next();
  } catch (error) {
    next(error);
  }
}
