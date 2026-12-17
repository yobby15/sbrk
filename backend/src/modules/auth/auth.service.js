import { auth as authRepository } from '../../config/repositories.js';
import { ApiError } from '../../utils/ApiError.js';
import { hashPassword, verifyPassword } from '../../utils/password.js';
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

export async function registerStudent({ username, nama, password }) {
  const user = await authRepository.createStudent({
    username,
    nama,
    password_hash: await hashPassword(password),
  });
  if (!user) {
    throw new ApiError(409, 'NIM_DUPLIKAT', 'NIM sudah terdaftar.');
  }
  return toPublicUser(user);
}

export async function listStudents() {
  return (await authRepository.listStudents()).map(toPublicUser);
}

function studentNotFound() {
  return new ApiError(404, 'STUDENT_NOT_FOUND', 'Mahasiswa tidak ditemukan.');
}

export async function updateStudent(userId, { password, ...changes }) {
  if (password !== undefined) changes.password_hash = await hashPassword(password);
  try {
    const user = await authRepository.updateStudent(userId, changes);
    if (!user) throw studentNotFound();
    return toPublicUser(user);
  } catch (error) {
    if (error.code === '23505') {
      throw new ApiError(409, 'NIM_DUPLIKAT', 'NIM sudah terdaftar.');
    }
    throw error;
  }
}

export async function deleteStudent(userId) {
  try {
    if (!(await authRepository.deleteStudent(userId))) throw studentNotFound();
    return { user_id: userId, dihapus: true };
  } catch (error) {
    if (error.code === '23503') {
      throw new ApiError(
        409,
        'STUDENT_HAS_BOOKINGS',
        'Mahasiswa ini memiliki riwayat pemesanan sehingga akunnya tidak dapat dihapus.',
      );
    }
    throw error;
  }
}

export async function login({ username, password }) {
  const user = await authRepository.findByUsername(username);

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
  if (!(await authRepository.invalidateTokens(userId))) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Sesi tidak valid atau sudah berakhir.');
  }
}

export async function getProfile(userId) {
  const user = await authRepository.findById(userId);

  if (!user) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Sesi tidak valid atau sudah berakhir.');
  }

  return toPublicUser(user);
}
