import { ApiError } from '../../utils/ApiError.js';
import * as ruanganRepository from './ruangan.repository.js';
import {
  validateCreateRoom,
  validateRoomId,
  validateRoomListQuery,
  validateUpdateRoom,
} from './ruangan.validation.js';

function roomNotFound() {
  return new ApiError(404, 'ROOM_NOT_FOUND', 'Ruangan tidak ditemukan.');
}

function isUniqueViolation(error) {
  return error?.code === '23505';
}

function isForeignKeyViolation(error) {
  return error?.code === '23503';
}

export async function listRooms(queryParams, user) {
  const filters = validateRoomListQuery(queryParams);

  if (filters.termasukNonaktif && user.peran !== 'ADMIN') {
    throw new ApiError(403, 'FORBIDDEN', 'Hanya admin yang dapat melihat ruangan nonaktif.');
  }

  return ruanganRepository.findAll(filters);
}

export async function getRoom(idParam, user) {
  const ruangId = validateRoomId(idParam);
  const room = await ruanganRepository.findById(ruangId);

  if (!room || (!room.status_aktif && user.peran !== 'ADMIN')) {
    throw roomNotFound();
  }

  return room;
}

export async function createRoom(body) {
  const input = validateCreateRoom(body);

  try {
    return await ruanganRepository.create(input);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ApiError(409, 'KODE_RUANG_DUPLIKAT', 'Kode ruangan sudah digunakan.');
    }
    throw error;
  }
}

export async function updateRoom(idParam, body) {
  const ruangId = validateRoomId(idParam);
  const changes = validateUpdateRoom(body);
  const current = await ruanganRepository.findById(ruangId);

  if (!current) {
    throw roomNotFound();
  }

  try {
    return await ruanganRepository.update(ruangId, changes);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ApiError(409, 'KODE_RUANG_DUPLIKAT', 'Kode ruangan sudah digunakan.');
    }
    throw error;
  }
}

export async function deleteRoom(idParam) {
  const ruangId = validateRoomId(idParam);
  const current = await ruanganRepository.findById(ruangId);

  if (!current) {
    throw roomNotFound();
  }

  try {
    await ruanganRepository.remove(ruangId);
    return { ruang_id: ruangId, dihapus: true };
  } catch (error) {
    if (isForeignKeyViolation(error)) {
      throw new ApiError(
        409,
        'ROOM_HAS_BOOKINGS',
        'Ruangan sudah memiliki riwayat pemesanan. Nonaktifkan ruangan alih-alih menghapusnya.',
      );
    }
    throw error;
  }
}
