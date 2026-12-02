import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiError } from '../../src/utils/ApiError.js';
import {
  validateBookingListQuery,
  validateBookingWindow,
  validateCreateBooking,
} from '../../src/modules/pemesanan/pemesanan.validation.js';

// 10:00 WIB
const NOW = new Date('2026-12-02T03:00:00.000Z');

test('validateBookingWindow menerima jadwal yang valid', () => {
  assert.deepEqual(
    validateBookingWindow(
      {
        tanggal: '2026-12-02',
        jam_mulai: '11:00',
        jam_selesai: '13:00',
      },
      NOW,
    ),
    {
      tanggal: '2026-12-02',
      jam_mulai: '11:00',
      jam_selesai: '13:00',
    },
  );
});

test('validateBookingWindow menolak jam selesai sebelum atau sama dengan jam mulai', () => {
  assert.throws(
    () =>
      validateBookingWindow(
        { tanggal: '2026-12-03', jam_mulai: '10:00', jam_selesai: '10:00' },
        NOW,
      ),
    (error) => error.details.some((detail) => detail.field === 'jam_selesai'),
  );
});

test('validateBookingWindow menolak durasi lebih dari 2 jam', () => {
  assert.throws(
    () =>
      validateBookingWindow(
        { tanggal: '2026-12-03', jam_mulai: '08:00', jam_selesai: '10:01' },
        NOW,
      ),
    (error) => error.details.some((detail) => detail.field === 'jam_selesai'),
  );
});

test('validateBookingWindow menerima durasi tepat 2 jam', () => {
  assert.doesNotThrow(() =>
    validateBookingWindow(
      { tanggal: '2026-12-03', jam_mulai: '08:00', jam_selesai: '10:00' },
      NOW,
    ),
  );
});

test('validateBookingWindow menolak tanggal lampau', () => {
  assert.throws(
    () =>
      validateBookingWindow(
        { tanggal: '2026-12-01', jam_mulai: '08:00', jam_selesai: '09:00' },
        NOW,
      ),
    (error) => error.details.some((detail) => detail.field === 'tanggal'),
  );
});

test('validateBookingWindow menolak jam yang sudah lewat pada hari ini', () => {
  assert.throws(
    () =>
      validateBookingWindow(
        { tanggal: '2026-12-02', jam_mulai: '08:00', jam_selesai: '09:00' },
        NOW,
      ),
    (error) => error.details.some((detail) => detail.field === 'jam_mulai'),
  );
});

test('validateBookingWindow menolak tanggal yang tidak ada di kalender', () => {
  assert.throws(
    () =>
      validateBookingWindow(
        { tanggal: '2026-02-30', jam_mulai: '08:00', jam_selesai: '09:00' },
        NOW,
      ),
    (error) => error.details.some((detail) => detail.field === 'tanggal'),
  );
});

test('validateCreateBooking menerima data lengkap', () => {
  assert.deepEqual(
    validateCreateBooking(
      {
        ruang_id: 1,
        tanggal: '2026-12-03',
        jam_mulai: '08:00',
        jam_selesai: '09:30',
        keperluan: 'Belajar kelompok',
      },
      NOW,
    ),
    {
      ruang_id: 1,
      tanggal: '2026-12-03',
      jam_mulai: '08:00',
      jam_selesai: '09:30',
      keperluan: 'Belajar kelompok',
    },
  );
});

test('validateCreateBooking menolak keperluan yang terlalu pendek', () => {
  assert.throws(
    () =>
      validateCreateBooking(
        {
          ruang_id: 1,
          tanggal: '2026-12-03',
          jam_mulai: '08:00',
          jam_selesai: '09:00',
          keperluan: 'a',
        },
        NOW,
      ),
    (error) => {
      assert.ok(error instanceof ApiError);
      assert.ok(error.details.some((detail) => detail.field === 'keperluan'));
      return true;
    },
  );
});

test('validateBookingListQuery memvalidasi status dan rentang tanggal', () => {
  assert.deepEqual(validateBookingListQuery({ status: 'aktif' }), {
    status: 'aktif',
    dari: undefined,
    sampai: undefined,
  });

  assert.throws(
    () => validateBookingListQuery({ status: 'semua_status' }),
    (error) => error.details[0].field === 'status',
  );

  assert.throws(
    () => validateBookingListQuery({ dari: '2026-12-05', sampai: '2026-12-01' }),
    (error) => error.details[0].field === 'sampai',
  );
});
