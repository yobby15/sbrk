import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiError } from '../../src/utils/ApiError.js';
import { validateLogin } from '../../src/modules/auth/auth.validation.js';

test('validateLogin menerima kredensial yang valid', () => {
  assert.deepEqual(validateLogin({ username: '23051204126', password: 'rahasia123' }), {
    username: '23051204126',
    password: 'rahasia123',
  });
});

test('validateLogin memangkas spasi pada username', () => {
  assert.equal(
    validateLogin({ username: '  admin  ', password: 'rahasia123' }).username,
    'admin',
  );
});

test('login dengan NIM mempertahankan nol di depan', () => {
  const input = validateLogin({ nim: ' 03051204126 ', password: 'rahasia123' });
  assert.deepEqual(input, { username: '03051204126', password: 'rahasia123' });
});

test('login menolak NIM dan username yang dikirim bersamaan', () => {
  assert.throws(
    () => validateLogin({ username: 'admin', nim: '23051204126', password: 'rahasia123' }),
    (error) => error.status === 400 && error.details[0].field === 'username',
  );
});

test('NIM harus berupa 11 digit, termasuk saat dipakai sebagai username', () => {
  for (const field of ['nim', 'username']) {
    for (const value of ['2305120412', '230512041267', '2305120412a', '23051 04126', 23051204126]) {
      assert.throws(
        () => validateLogin({ [field]: value, password: 'rahasia123' }),
        (error) => error.code === 'VALIDATION_ERROR' && error.details[0].field === field,
      );
    }
  }
});

test('validateLogin menolak username kosong dan password pendek', () => {
  assert.throws(
    () => validateLogin({ username: ' ', password: '123' }),
    (error) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.status, 400);
      assert.equal(error.code, 'VALIDATION_ERROR');
      assert.deepEqual(
        error.details.map((detail) => detail.field),
        ['username', 'password'],
      );
      return true;
    },
  );
});

test('validateLogin menolak username berspasi', () => {
  assert.throws(
    () => validateLogin({ username: 'admin uji', password: 'rahasia123' }),
    (error) => error.details[0].field === 'username',
  );
});

test('validateLogin menolak body yang bukan objek', () => {
  assert.throws(() => validateLogin(null), (error) => error.code === 'VALIDATION_ERROR');
});
