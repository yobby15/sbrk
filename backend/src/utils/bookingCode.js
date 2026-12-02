import { randomInt } from 'node:crypto';

export const BOOKING_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateBookingCode(tanggal) {
  const datePart = String(tanggal).replaceAll('-', '');
  let suffix = '';

  for (let index = 0; index < 6; index += 1) {
    suffix += BOOKING_CODE_ALPHABET[randomInt(0, BOOKING_CODE_ALPHABET.length)];
  }

  return `SBRK-${datePart}-${suffix}`;
}
