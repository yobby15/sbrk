import test from 'node:test';
import assert from 'node:assert/strict';
import { startDummyApi } from '../helpers/dummyApi.js';

test('jadwal hanya menampilkan jam aktif per ruangan dan tanggal, tanpa data pemesan', async (t) => {
  const { request, login } = await startDummyApi(t);
  const tanggal = '2026-12-03';
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse(`${tanggal}T07:30:00+07:00`) });
  const student = await login('23051204126');
  const admin = await login('admin');
  const path = `/ruangan/1/jadwal?tanggal=${tanggal}`;
  const schedule = (token) => request(path, { token });
  const book = async (token, slot, overrides = {}) => {
    const result = await request('/pemesanan', {
      method: 'POST', token,
      body: { ruang_id: 1, tanggal, ...slot, keperluan: 'Belajar kelompok', ...overrides },
    });
    assert.equal(result.status, 201);
    return result.data.booking_id;
  };

  assert.equal((await request(path)).status, 401);
  for (const query of ['', '?tanggal=2026-02-30', '?tanggal=03-12-2026']) {
    const invalid = await request('/ruangan/1/jadwal' + query, { token: student });
    assert.equal(invalid.status, 400);
    assert.equal(invalid.details[0].field, 'tanggal');
  }
  assert.equal((await request(`/ruangan/999/jadwal?tanggal=${tanggal}`, { token: admin })).status, 404);
  assert.deepEqual((await schedule(student)).data.slot_terisi, []);

  const early = { jam_mulai: '08:00', jam_selesai: '09:00' };
  const late = { jam_mulai: '10:00', jam_selesai: '11:00' };
  const laterId = await book(admin, late);
  await book(student, early);
  await book(admin, early, { ruang_id: 2 });
  await book(admin, late, { tanggal: '2026-12-04' });
  assert.deepEqual((await schedule(student)).data, {
    ruang_id: 1, tanggal, slot_terisi: [early, late],
  });

  await request(`/pemesanan/${laterId}/batal`, { method: 'PATCH', token: admin });
  assert.deepEqual((await schedule(student)).data.slot_terisi, [early]);
  await request('/ruangan/1', { method: 'PATCH', token: admin, body: { status_aktif: false } });
  assert.equal((await schedule(student)).status, 404);
  assert.deepEqual((await schedule(admin)).data.slot_terisi, [early]);
  t.mock.timers.tick(2 * 60 * 60 * 1000);
  assert.deepEqual((await schedule(admin)).data.slot_terisi, []);
});
