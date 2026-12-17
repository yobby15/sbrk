import { ApiError } from '../../utils/ApiError.js';

function asObject(body) {
  return body && typeof body === 'object' && !Array.isArray(body) ? body : {};
}

function parseNim(value, errors, field = 'nim') {
  const nim = typeof value === 'string' ? value.trim() : '';
  if (!/^\d{11}$/.test(nim)) {
    errors.push({ field, message: 'NIM harus berupa teks 11 digit.' });
  }
  return nim;
}

function loginUsername(source, errors) {
  if (source.nim !== undefined) {
    if (source.username !== undefined) {
      errors.push({ field: 'username', message: 'Gunakan salah satu dari username atau NIM.' });
    }
    return parseNim(source.nim, errors);
  }

  const username = typeof source.username === 'string' ? source.username.trim() : '';
  if (/^\d/.test(username)) return parseNim(username, errors, 'username');

  // Admin dan akun uji lama dapat memakai nama akun, bukan NIM.
  if (!username) {
    errors.push({ field: 'username', message: 'Username wajib diisi.' });
  } else if (username.length < 3 || username.length > 50) {
    errors.push({ field: 'username', message: 'Username harus 3-50 karakter.' });
  } else if (/\s/.test(username)) {
    errors.push({ field: 'username', message: 'Username tidak boleh mengandung spasi.' });
  }
  return username;
}

function parsePassword(value, errors) {
  const password = typeof value === 'string' ? value : '';
  if (!password) {
    errors.push({ field: 'password', message: 'Password wajib diisi.' });
  } else if (password.length < 6 || password.length > 72) {
    errors.push({ field: 'password', message: 'Password harus 6-72 karakter.' });
  }
  return password;
}

export function validateLogin(body) {
  const source = asObject(body);
  const errors = [];
  const username = loginUsername(source, errors);
  const password = parsePassword(source.password, errors);

  if (errors.length) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Data login tidak valid.', errors);
  }

  return { username, password };
}

function parseStudentPassword(value, errors) {
  const password = parsePassword(value, errors);
  // bcrypt hanya memakai 72 byte pertama, termasuk untuk teks multibyte.
  if (password.length <= 72 && Buffer.byteLength(password) > 72) {
    errors.push({ field: 'password', message: 'Password maksimal 72 byte.' });
  }
  return password;
}

function parseStudentName(value, errors) {
  const nama = typeof value === 'string' ? value.trim() : '';
  if (!nama || nama.length > 100) {
    errors.push({ field: 'nama', message: 'Nama harus 1-100 karakter.' });
  }
  return nama;
}

export function validateRegistration(body) {
  const source = asObject(body);
  const errors = [];
  const username = parseNim(source.nim, errors);
  const password = parseStudentPassword(source.password, errors);
  const nama = parseStudentName(source.nama, errors);
  if (source.peran !== undefined && source.peran !== 'USER') {
    errors.push({ field: 'peran', message: 'Akun mahasiswa hanya boleh memiliki peran USER.' });
  }
  if (errors.length) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Data mahasiswa tidak valid.', errors);
  }
  return { username, nama, password };
}

export function validateStudentId(value) {
  const id = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(id) || id < 1) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'ID mahasiswa tidak valid.');
  }
  return id;
}

export function validateStudentUpdate(body) {
  const source = asObject(body);
  const errors = [];
  const changes = {};
  const fields = Object.keys(source);
  if (!fields.length || fields.some((field) => !['nim', 'nama', 'password'].includes(field))) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Hanya NIM, nama, dan password yang dapat diubah.');
  }
  if (source.nim !== undefined) changes.username = parseNim(source.nim, errors);
  if (source.nama !== undefined) changes.nama = parseStudentName(source.nama, errors);
  if (source.password !== undefined) changes.password = parseStudentPassword(source.password, errors);
  if (errors.length) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Data mahasiswa tidak valid.', errors);
  }
  return changes;
}
