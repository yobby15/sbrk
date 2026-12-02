import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiError } from '../../src/utils/ApiError.js';
import {
  validateCreateRoom,
  validateRoomId,
  validateRoomListQuery,
  validateUpdateRoom,
} from '../../src/modules/ruangan/ruangan.validation.js';

const validRoom = {
  kode_ruang: 'gkb-101',
  nama_ruang: 'Ruang Kuliah 101',
  gedung: 'GKB',
  lantai: '1',
  kapasitas: 40,
  fasilitas: ['AC', 'Proyektor', 'AC'],
};

test('validateCreateRoom menormalkan kode dan menghapus fasilitas duplikat', () => {
  assert.deepEqual(validateCreateRoom(validRoom), {
    kode_ruang: 'GKB-101',
    nama_ruang: 'Ruang Kuliah 101',
    gedung: 'GKB',
    lantai: '1',
    kapasitas: 40,
    fasilitas: ['AC', 'Proyektor'],
    status_aktif: true,
  });
});

test('validateCreateRoom menolak data yang tidak lengkap', () => {
  assert.throws(
    () => validateCreateRoom({}),
    (error) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.status, 400);
      assert.equal(error.code, 'VALIDATION_ERROR');
      assert.ok(error.details.length >= 5);
      return true;
    },
  );
});

test('validateCreateRoom menolak kapasitas negatif dan kode tidak valid', () => {
  assert.throws(
    () =>
      validateCreateRoom({
        ...validRoom,
        kode_ruang: 'GKB 101',
        kapasitas: -1,
      }),
    (error) => {
      const fields = error.details.map((detail) => detail.field);
      assert.ok(fields.includes('kode_ruang'));
      assert.ok(fields.includes('kapasitas'));
      return true;
    },
  );
});

test('validateCreateRoom menolak fasilitas yang bukan array', () => {
  assert.throws(
    () => validateCreateRoom({ ...validRoom, fasilitas: 'AC' }),
    (error) => error.details.some((detail) => detail.field === 'fasilitas'),
  );
});

test('validateUpdateRoom menerima perubahan sebagian', () => {
  assert.deepEqual(validateUpdateRoom({ kapasitas: '50', status_aktif: false }), {
    kapasitas: 50,
    status_aktif: false,
  });
});

test('validateUpdateRoom menolak body kosong', () => {
  assert.throws(() => validateUpdateRoom({}), (error) => error.code === 'VALIDATION_ERROR');
});

test('validateRoomListQuery mem-parsing filter katalog', () => {
  assert.deepEqual(
    validateRoomListQuery({
      q: ' lab ',
      kapasitas_min: '25',
      fasilitas: 'AC, Proyektor',
      termasuk_nonaktif: 'true',
    }),
    {
      q: 'lab',
      kapasitasMin: 25,
      fasilitas: ['AC', 'Proyektor'],
      termasukNonaktif: true,
    },
  );
});

test('validateRoomListQuery menolak kapasitas_min tidak valid', () => {
  assert.throws(
    () => validateRoomListQuery({ kapasitas_min: 'banyak' }),
    (error) => error.details[0].field === 'kapasitas_min',
  );
});

test('validateRoomId menolak ID nol dan menerima ID positif', () => {
  assert.equal(validateRoomId('3'), 3);
  assert.throws(() => validateRoomId('0'), (error) => error.code === 'VALIDATION_ERROR');
  assert.throws(() => validateRoomId('abc'), (error) => error.code === 'VALIDATION_ERROR');
});
