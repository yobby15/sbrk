import { withTransaction } from '../../config/db.js';
import { ApiError } from '../../utils/ApiError.js';
import { generateBookingCode } from '../../utils/bookingCode.js';
import { dateKey } from '../../utils/time.js';
import * as ruanganRepository from '../ruangan/ruangan.repository.js';
import { validateRoomListQuery } from '../ruangan/ruangan.validation.js';
import * as pemesananRepository from './pemesanan.repository.js';
import {
  validateBookingWindow,
  validateCreateBooking,
} from './pemesanan.validation.js';

export async function findAvailableRooms(queryParams) {
  const window = validateBookingWindow(queryParams);
  const { q, kapasitasMin, fasilitas } = validateRoomListQuery(queryParams);

  const rooms = await ruanganRepository.findAvailable({
    tanggal: window.tanggal,
    jamMulai: window.jam_mulai,
    jamSelesai: window.jam_selesai,
    q,
    kapasitasMin,
    fasilitas,
  });

  return {
    data: rooms,
    meta: {
      tanggal: window.tanggal,
      jam_mulai: window.jam_mulai,
      jam_selesai: window.jam_selesai,
      total: rooms.length,
    },
  };
}

export async function createBooking(body, user) {
  const input = validateCreateBooking(body);

  return withTransaction(async (client) => {
    // Menyerialkan request pada ruang dan tanggal yang sama.
    await client.query('SELECT pg_advisory_xact_lock($1::int, $2::int)', [
      input.ruang_id,
      dateKey(input.tanggal),
    ]);

    const room = await ruanganRepository.findByIdForUpdate(client, input.ruang_id);
    if (!room) {
      throw new ApiError(404, 'ROOM_NOT_FOUND', 'Ruangan tidak ditemukan.');
    }

    if (!room.status_aktif) {
      throw new ApiError(409, 'ROOM_INACTIVE', 'Ruangan sedang dinonaktifkan.');
    }

    const conflict = await pemesananRepository.findConflict(client, input);
    if (conflict) {
      throw new ApiError(
        409,
        'BOOKING_CONFLICT',
        'Ruangan sudah dipesan pada rentang waktu tersebut.',
      );
    }

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const kodeBooking = generateBookingCode(input.tanggal);
      const created = await pemesananRepository.insert(client, {
        ...input,
        kode_booking: kodeBooking,
        user_id: user.user_id,
      });

      if (created) {
        return pemesananRepository.serializeBooking({
          ...created,
          ...room,
          status_tampil: 'AKTIF',
        });
      }
    }

    throw new ApiError(
      500,
      'BOOKING_CODE_UNAVAILABLE',
      'Kode booking gagal dibuat. Silakan coba lagi.',
    );
  });
}
