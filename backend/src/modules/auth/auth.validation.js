import { ApiError } from '../../utils/ApiError.js';

function asObject(body) {
  return body && typeof body === 'object' && !Array.isArray(body) ? body : {};
}

export function validateLogin(body) {
  const source = asObject(body);
  const errors = [];

  const username = typeof source.username === 'string' ? source.username.trim() : '';
  const password = typeof source.password === 'string' ? source.password : '';

  if (!username) {
    errors.push({ field: 'username', message: 'Username wajib diisi.' });
  } else if (username.length < 3 || username.length > 50) {
    errors.push({ field: 'username', message: 'Username harus 3-50 karakter.' });
  } else if (/\s/.test(username)) {
    errors.push({ field: 'username', message: 'Username tidak boleh mengandung spasi.' });
  }

  if (!password) {
    errors.push({ field: 'password', message: 'Password wajib diisi.' });
  } else if (password.length < 6 || password.length > 72) {
    errors.push({ field: 'password', message: 'Password harus 6-72 karakter.' });
  }

  if (errors.length) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Data login tidak valid.', errors);
  }

  return { username, password };
}
