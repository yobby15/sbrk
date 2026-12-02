import test from 'node:test';
import assert from 'node:assert/strict';
import { isTimeOverlap, rangesOverlap } from '../../src/modules/pemesanan/bentrok.js';

test('rangesOverlap: rentang bersentuhan tidak dianggap bentrok', () => {
  assert.equal(rangesOverlap(480, 540, 540, 600), false);
  assert.equal(rangesOverlap(540, 600, 480, 540), false);
});

test('rangesOverlap: overlap awal, akhir, dan tertelan', () => {
  assert.equal(rangesOverlap(480, 600, 540, 660), true);
  assert.equal(rangesOverlap(540, 660, 480, 600), true);
  assert.equal(rangesOverlap(480, 720, 540, 600), true);
});

test('rangesOverlap: rentang sama persis dianggap bentrok', () => {
  assert.equal(rangesOverlap(480, 600, 480, 600), true);
});

test('isTimeOverlap: membandingkan jam booking dalam format HH:mm', () => {
  const a = { jam_mulai: '08:00', jam_selesai: '10:00' };

  assert.equal(isTimeOverlap(a, { jam_mulai: '09:00', jam_selesai: '11:00' }), true);
  assert.equal(isTimeOverlap(a, { jam_mulai: '10:00', jam_selesai: '12:00' }), false);
  assert.equal(isTimeOverlap(a, { jam_mulai: '07:00', jam_selesai: '08:00' }), false);
});
