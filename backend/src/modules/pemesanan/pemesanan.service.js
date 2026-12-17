import { env } from '../../config/env.js';
import {
  pemesanan as pemesananRepository,
  ruangan as ruanganRepository,
} from '../../config/repositories.js';
import { ApiError } from '../../utils/ApiError.js';
import { generateBookingCode } from '../../utils/bookingCode.js';
import { formatTime } from '../../utils/time.js';
import { getRoom } from '../ruangan/ruangan.service.js';
import { validateRoomListQuery } from '../ruangan/ruangan.validation.js';
import {
  validateBookingCursor,
  validateBookingId,
  validateBookingListQuery,
  validateBookingWindow,
  validateCreateBooking,
  validateScheduleDate,
} from './pemesanan.validation.js';

function serializeBooking(row) {
  return {
    booking_id: row.booking_id,
    kode_booking: row.kode_booking,
    ruang_id: row.ruang_id,
    kode_ruang: row.kode_ruang,
    nama_ruang: row.nama_ruang,
    gedung: row.gedung,
    lantai: row.lantai,
    tanggal: row.tanggal,
    jam_mulai: formatTime(row.jam_mulai),
    jam_selesai: formatTime(row.jam_selesai),
    keperluan: row.keperluan,
    status: row.status,
    status_tampil: row.status_tampil,
    created_at: row.created_at,
    cancelled_at: row.cancelled_at,
  };
}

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

export async function getRoomSchedule(idParam, dateParam, user) {
  const tanggal = validateScheduleDate(dateParam);
  const room = await getRoom(idParam, user);
  const slots = await pemesananRepository.findOccupiedSlots(room.ruang_id, tanggal);

  return {
    ruang_id: room.ruang_id,
    tanggal,
    slot_terisi: slots.map(({ jam_mulai, jam_selesai }) => ({
      jam_mulai: formatTime(jam_mulai),
      jam_selesai: formatTime(jam_selesai),
    })),
  };
}

export async function createBooking(body, user) {
  const input = validateCreateBooking(body);

  return pemesananRepository.withTransaction(async (client) => {
    await pemesananRepository.lockRoomDate(client, input.ruang_id, input.tanggal);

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

    if (user.peran === 'USER') {
      const active = await pemesananRepository.lockAndCountActive(client, user.user_id);
      if (active >= env.maxActiveBookings) {
        throw new ApiError(
          409,
          'BOOKING_QUOTA_EXCEEDED',
          `Maksimal ${env.maxActiveBookings} pemesanan aktif per mahasiswa.`,
        );
      }
    }

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const kodeBooking = generateBookingCode(input.tanggal);
      const created = await pemesananRepository.insert(client, {
        ...input,
        kode_booking: kodeBooking,
        user_id: user.user_id,
      });

      if (created) {
        return serializeBooking({
          ...room,
          ...created,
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

export async function listBookings(queryParams, user) {
  const filters = validateBookingListQuery(queryParams);
  const rows = await pemesananRepository.findByUser(user.user_id, filters);
  return rows.map(serializeBooking);
}

export async function listStudentBookings(queryParams) {
  const rows = await pemesananRepository.findStudentBookings(validateBookingListQuery(queryParams));
  return rows.map((row) => ({
    ...serializeBooking(row),
    pemesan: { nama: row.nama, username: row.username },
  }));
}

export async function countNewBookings(after) {
  return pemesananRepository.countNewBookings(validateBookingCursor(after));
}

export async function getBooking(idParam, user) {
  const bookingId = validateBookingId(idParam);
  const row = await pemesananRepository.findByIdForUser(bookingId, user.user_id);

  if (!row) {
    throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Pemesanan tidak ditemukan.');
  }

  return serializeBooking(row);
}

async function lockBooking(client, bookingId, studentsOnly) {
  const booking = await pemesananRepository.findForUpdate(client, bookingId);
  if (!booking || (studentsOnly && booking.peran_pemesan !== 'USER')) {
    throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Pemesanan tidak ditemukan.');
  }
  return booking;
}

export async function deleteStudentBooking(idParam) {
  const bookingId = validateBookingId(idParam);
  return pemesananRepository.withTransaction(async (client) => {
    const booking = await lockBooking(client, bookingId, true);
    if (!['DIBATALKAN', 'SELESAI'].includes(booking.status_tampil)) {
      throw new ApiError(
        409,
        'BOOKING_STILL_ACTIVE',
        'Hanya pemesanan yang sudah selesai atau dibatalkan yang dapat dihapus.',
      );
    }
    await pemesananRepository.remove(client, bookingId);
    return { booking_id: bookingId, dihapus: true };
  });
}

export async function cancelBooking(idParam, user, { asAdmin = false } = {}) {
  const bookingId = validateBookingId(idParam);
  // Rute riwayat pribadi tetap hanya untuk pemilik, termasuk saat admin login.
  const manageStudents = asAdmin && user.peran === 'ADMIN';

  return pemesananRepository.withTransaction(async (client) => {
    const booking = await lockBooking(client, bookingId, manageStudents);

    if (!manageStudents && booking.user_id !== user.user_id) {
      throw new ApiError(403, 'FORBIDDEN', 'Anda hanya dapat membatalkan pemesanan sendiri.');
    }

    if (booking.status !== 'AKTIF') {
      throw new ApiError(409, 'BOOKING_NOT_ACTIVE', 'Pemesanan ini sudah tidak aktif.');
    }

    if (booking.sudah_mulai) {
      throw new ApiError(
        409,
        'BOOKING_ALREADY_STARTED',
        'Pemesanan yang sudah dimulai tidak dapat dibatalkan.',
      );
    }

    const cancelled = await pemesananRepository.cancel(client, bookingId);

    return serializeBooking({
      ...booking,
      ...cancelled,
      status_tampil: 'DIBATALKAN',
    });
  });
}
