import test from 'node:test';
import assert from 'node:assert/strict';
import { startDummyApi } from '../helpers/dummyApi.js';

test('kuota mahasiswa berlaku lintas ruang dan dilepas saat batal atau selesai', async (t) => {
  process.env.MAX_ACTIVE_BOOKINGS = '1';
  const { request, login } = await startDummyApi(t);
  const tanggal = '2026-12-03';
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse(`${tanggal}T07:30:00+07:00`) });
  const student = await login('23051204126');
  const admin = await login('admin');
  const book = (token, ruang_id, jam_mulai = '08:00', jam_selesai = '09:00') =>
    request('/pemesanan', {
      method: 'POST',
      token,
      body: { ruang_id, tanggal, jam_mulai, jam_selesai, keperluan: 'Belajar kelompok' },
    });

  const replies = await Promise.all([book(student, 1), book(student, 2)]);
  assert.deepEqual(replies.map((reply) => reply.status).sort(), [201, 409]);
  assert.equal(replies.find((reply) => reply.status === 409).code, 'BOOKING_QUOTA_EXCEEDED');
  const first = replies.find((reply) => reply.status === 201).data;
  assert.equal((await book(student, first.ruang_id)).code, 'BOOKING_CONFLICT');
  const active = await request('/pemesanan?status=aktif', { token: student });
  assert.deepEqual(active.data.map((row) => row.booking_id), [first.booking_id]);

  const cancelled = await request(`/pemesanan/${first.booking_id}/batal`, {
    token: student, method: 'PATCH',
  });
  assert.equal(cancelled.data.status, 'DIBATALKAN');
  const replacement = await book(student, first.ruang_id);
  assert.equal(replacement.status, 201);
  assert.equal((await book(admin, 3)).status, 201);
  assert.equal((await book(admin, 4)).status, 201);

  // Saat sesi berlangsung masih dihitung, setelah 09:00 WIB kuota kembali.
  t.mock.timers.tick(60 * 60 * 1000);
  assert.equal((await book(student, 1, '10:00', '11:00')).code, 'BOOKING_QUOTA_EXCEEDED');
  t.mock.timers.tick(60 * 60 * 1000);
  assert.equal((await book(student, 1, '10:00', '11:00')).status, 201);
  const done = await request('/pemesanan?status=selesai', { token: student });
  assert.deepEqual(done.data.map((row) => row.booking_id), [replacement.data.booking_id]);
});
