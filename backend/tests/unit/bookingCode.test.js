import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOOKING_CODE_ALPHABET,
  generateBookingCode,
} from '../../src/utils/bookingCode.js';

test('generateBookingCode memakai format SBRK-YYYYMMDD-XXXXXX', () => {
  const code = generateBookingCode('2026-12-03');

  assert.match(code, /^SBRK-20261203-[A-Z2-9]{6}$/);
  assert.equal(code.length, 20);
});

test('generateBookingCode hanya memakai karakter yang tidak ambigu', () => {
  for (let index = 0; index < 50; index += 1) {
    const suffix = generateBookingCode('2026-12-03').slice(-6);
    for (const character of suffix) {
      assert.ok(BOOKING_CODE_ALPHABET.includes(character));
    }
  }
});
