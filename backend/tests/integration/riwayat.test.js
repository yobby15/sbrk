import test from 'node:test';
import assert from 'node:assert/strict';
import { startDummyApi } from '../helpers/dummyApi.js';

test('riwayat pribadi memfilter status dan kedua batas tanggal tanpa menampilkan akun lain', async (t) => {
  const { request, login } = await startDummyApi(t);
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-02T08:00:00+07:00') });
  const student = await login('23051204126');
  const admin = await login('admin');
  const book = async (token, tanggal) => {
    const result = await request('/pemesanan', {
      method: 'POST',
      token,
      body: {
        ruang_id: 1, tanggal, jam_mulai: '09:00', jam_selesai: '10:00', keperluan: 'Diskusi kelas',
      },
    });
    assert.equal(result.status, 201);
    return result.data.booking_id;
  };
  const history = async (token, query = '') => {
    const result = await request(`/pemesanan${query}`, { token });
    assert.equal(result.status, 200);
    assert.equal(result.meta.total, result.data.length);
    return result.data.map((row) => row.booking_id);
  };

  const cancelled = await book(student, '2026-12-03');
  const path = `/pemesanan/${cancelled}`;
  assert.equal((await request(path, { token: admin })).status, 404);
  assert.equal((await request(`${path}/batal`, { token: admin, method: 'PATCH' })).status, 403);
  assert.equal((await request(`${path}/batal`, { token: student, method: 'PATCH' })).status, 200);
  const other = await book(admin, '2026-12-03');
  const active = await book(student, '2026-12-04');

  assert.deepEqual(await history(admin), [other]);
  assert.deepEqual(await history(student), [active, cancelled]);
  assert.deepEqual(await history(student, '?status=dibatalkan'), [cancelled]);
  assert.deepEqual(await history(student, '?status=aktif'), [active]);
  assert.deepEqual(await history(student, '?dari=2026-12-03&sampai=2026-12-03'), [cancelled]);
  assert.deepEqual(await history(student, '?status=aktif&sampai=2026-12-03'), []);
  assert.equal((await request(path, { token: student })).data.status_tampil, 'DIBATALKAN');
});
