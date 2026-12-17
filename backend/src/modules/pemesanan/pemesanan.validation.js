import { ApiError } from '../../utils/ApiError.js';
import {
  isFutureBooking,
  parseDateOnly,
  parseTimeValue,
  todayInJakarta,
} from '../../utils/time.js';

function asObject(body) {
  return body && typeof body === 'object' && !Array.isArray(body) ? body : {};
}

function fail(errors) {
  if (errors.length) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Data pemesanan tidak valid.', errors);
  }
}

function appendBookingWindow(source, errors, now) {
  const tanggal = parseDateOnly(source.tanggal);
  if (!tanggal) {
    errors.push({ field: 'tanggal', message: 'tanggal harus berformat YYYY-MM-DD dan valid.' });
  }

  const mulai = parseTimeValue(source.jam_mulai);
  if (!mulai) {
    errors.push({ field: 'jam_mulai', message: 'jam_mulai harus berformat HH:mm.' });
  }

  const selesai = parseTimeValue(source.jam_selesai);
  if (!selesai) {
    errors.push({ field: 'jam_selesai', message: 'jam_selesai harus berformat HH:mm.' });
  }

  if (mulai && selesai) {
    if (selesai.minutes <= mulai.minutes) {
      errors.push({
        field: 'jam_selesai',
        message: 'Jam selesai harus lebih besar daripada jam mulai.',
      });
    } else if (selesai.minutes - mulai.minutes > 120) {
      errors.push({
        field: 'jam_selesai',
        message: 'Durasi pemesanan maksimal 2 jam per sesi.',
      });
    }
  }

  if (tanggal && mulai) {
    const today = todayInJakarta(now);
    if (tanggal < today) {
      errors.push({ field: 'tanggal', message: 'Tanggal pemesanan tidak boleh di masa lalu.' });
    } else if (tanggal === today && !isFutureBooking(tanggal, mulai.normalized, now)) {
      errors.push({ field: 'jam_mulai', message: 'Waktu mulai pemesanan sudah lewat.' });
    }
  }

  return {
    tanggal,
    jam_mulai: mulai?.normalized,
    jam_selesai: selesai?.normalized,
  };
}

export function validateScheduleDate(value) {
  const tanggal = parseDateOnly(value);
  if (!tanggal) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Tanggal jadwal tidak valid.', [
      { field: 'tanggal', message: 'tanggal wajib berformat YYYY-MM-DD dan valid.' },
    ]);
  }
  return tanggal;
}

export function validateBookingWindow(input, now = new Date()) {
  const source = asObject(input);
  const errors = [];
  const window = appendBookingWindow(source, errors, now);
  fail(errors);
  return window;
}

export function validateCreateBooking(body, now = new Date()) {
  const source = asObject(body);
  const errors = [];

  const ruangId = Number(source.ruang_id);
  if (!Number.isInteger(ruangId) || ruangId <= 0) {
    errors.push({ field: 'ruang_id', message: 'ruang_id harus bilangan bulat positif.' });
  }

  const window = appendBookingWindow(source, errors, now);

  const keperluan = typeof source.keperluan === 'string' ? source.keperluan.trim() : '';
  if (keperluan.length < 5 || keperluan.length > 255) {
    errors.push({ field: 'keperluan', message: 'keperluan harus 5-255 karakter.' });
  }

  fail(errors);

  return {
    ruang_id: ruangId,
    ...window,
    keperluan,
  };
}

export function validateBookingId(value) {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'ID pemesanan tidak valid.', [
      { field: 'id', message: 'ID pemesanan harus bilangan bulat positif.' },
    ]);
  }
  return id;
}

export function validateBookingCursor(value = '0') {
  if (typeof value !== 'string' || !/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Parameter setelah harus berupa ID pemesanan atau 0.');
  }
  return Number(value);
}

export function validateBookingListQuery(query = {}) {
  const errors = [];
  const status = query.status || 'semua';

  if (!['semua', 'aktif', 'selesai', 'dibatalkan'].includes(status)) {
    errors.push({
      field: 'status',
      message: 'status harus salah satu dari: semua, aktif, selesai, dibatalkan.',
    });
  }

  let dari;
  if (query.dari !== undefined && query.dari !== '') {
    dari = parseDateOnly(query.dari);
    if (!dari) {
      errors.push({ field: 'dari', message: 'dari harus berformat YYYY-MM-DD dan valid.' });
    }
  }

  let sampai;
  if (query.sampai !== undefined && query.sampai !== '') {
    sampai = parseDateOnly(query.sampai);
    if (!sampai) {
      errors.push({ field: 'sampai', message: 'sampai harus berformat YYYY-MM-DD dan valid.' });
    }
  }

  if (dari && sampai && dari > sampai) {
    errors.push({ field: 'sampai', message: 'sampai tidak boleh lebih awal daripada dari.' });
  }

  fail(errors);

  return { status, dari, sampai };
}
