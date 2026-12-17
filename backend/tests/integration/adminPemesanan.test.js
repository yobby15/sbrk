import assert from 'node:assert/strict';
import test from 'node:test';
import { startDummyApi } from '../helpers/dummyApi.js';

test('kelola pemesanan mahasiswa hanya melalui akses admin', async (t) => {
  const { request, login } = await startDummyApi(t);
  const tanggal = '2026-12-03';
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse(`${tanggal}T08:00:00+07:00`) });
  const admin = await login('admin');
  const student = await login('23051204126');
  const other = { nim: '03051204127', nama: 'Mahasiswa Lain', password: 'password-uji' };
  await request('/auth/register', { method: 'POST', token: admin, body: other });
  const second = await login(other.nim);
  const base = '/admin/pemesanan';
  const list = (params = '') => request(base + params, { token: admin });
  const cancel = (id) => request(`${base}/${id}/batal`, { method: 'PATCH', token: admin });
  const remove = (id, token = admin) => request(`${base}/${id}`, { method: 'DELETE', token });
  const book = async (token, ruang_id, date = tanggal) => {
    const result = await request('/pemesanan', {
      method: 'POST', token,
      body: { ruang_id, tanggal: date, jam_mulai: '09:00', jam_selesai: '10:00', keperluan: 'Diskusi kelas' },
    });
    assert.equal(result.status, 201);
    return result.data.booking_id;
  };

  const first = await book(student, 1, '2026-12-04');
  const latest = await book(second, 2);
  const own = await book(admin, 3);

  await t.test('melindungi daftar, notifikasi, pembatalan dan penghapusan lintas akun', async () => {
    for (const [path, method] of [['', 'GET'], ['/baru', 'GET'], [`/${first}/batal`, 'PATCH'], [`/${first}`, 'DELETE']]) {
      assert.equal((await request(base + path, { method })).status, 401);
      assert.equal((await request(base + path, { method, token: second })).status, 403);
    }
    const attempt = await request(`/pemesanan/${first}/batal?asAdmin=true`, {
      method: 'PATCH', token: second, body: { asAdmin: true },
    });
    assert.equal(attempt.status, 403);
    assert.equal((await cancel(own)).status, 404);
    assert.equal((await cancel('abc')).status, 400);
    assert.equal((await cancel(9999)).status, 404);
    assert.equal((await remove(own)).status, 404);
    assert.equal((await remove('abc')).status, 400);
    const active = await remove(first);
    assert.equal(active.status, 409);
    assert.equal(active.code, 'BOOKING_STILL_ACTIVE');
    const history = await request('/pemesanan', { token: student });
    assert.deepEqual(history.data.map((b) => b.booking_id), [first]);
    assert.ok(!('pemesan' in history.data[0]));
  });

  await t.test('daftar terbaru, identitas, rentang tanggal dan jumlah baru', async () => {
    const all = await list();
    assert.equal(all.meta.total, 2);
    assert.deepEqual(all.data.map((b) => b.booking_id), [latest, first]);
    assert.deepEqual(all.data[0].pemesan, { nama: other.nama, username: other.nim });
    assert.equal(all.data[0].keperluan, 'Diskusi kelas');
    const filtered = await list(`?status=aktif&dari=${tanggal}&sampai=${tanggal}`);
    assert.deepEqual(filtered.data.map((b) => b.booking_id), [latest]);
    assert.equal((await list('?status=salah')).status, 400);
    assert.equal((await list('/baru')).data.total, 2);
    assert.equal((await list(`/baru?setelah=${first}`)).data.total, 1);
    assert.equal((await list(`/baru?setelah=${latest}`)).data.total, 0);
    assert.equal((await list('/baru?setelah=-1')).status, 400);
  });

  await t.test('satu pembatalan berhasil, riwayat berubah dan slot dapat dipesan lagi', async () => {
    const responses = await Promise.all([cancel(first), cancel(first)]);
    assert.deepEqual(responses.map((r) => r.status).sort(), [200, 409]);
    assert.equal(responses.find((r) => r.status === 409).code, 'BOOKING_NOT_ACTIVE');
    const detail = await request(`/pemesanan/${first}`, { token: student });
    assert.equal(detail.data.status_tampil, 'DIBATALKAN');
    assert.ok(detail.data.cancelled_at);
    assert.equal((await list('?status=dibatalkan')).data[0].booking_id, first);
    assert.equal((await list('/baru')).data.total, 1);
    await book(second, 1, '2026-12-04');
  });

  await t.test('admin tidak dapat membatalkan saat mulai maupun setelah selesai', async () => {
    t.mock.timers.tick(60 * 60 * 1000);
    assert.equal((await cancel(latest)).code, 'BOOKING_ALREADY_STARTED');
    assert.equal((await remove(latest)).code, 'BOOKING_STILL_ACTIVE');
    t.mock.timers.tick(61 * 60 * 1000);
    assert.equal((await cancel(latest)).code, 'BOOKING_ALREADY_STARTED');
    assert.deepEqual((await list('?status=selesai')).data.map((b) => b.booking_id), [latest]);
    assert.equal((await list('/baru')).data.total, 1);
  });

  await t.test('hanya admin dapat menghapus riwayat batal atau selesai tanpa menghapus pesanan lain', async () => {
    assert.equal((await remove(first, student)).status, 403);
    assert.equal((await remove(latest, second)).status, 403);
    const attempts = await Promise.all([remove(first), remove(first)]);
    assert.deepEqual(attempts.map((r) => r.status).sort(), [200, 404]);
    assert.deepEqual(attempts.find((r) => r.status === 200).data, { booking_id: first, dihapus: true });
    assert.equal((await request(`/pemesanan/${first}`, { token: student })).status, 404);
    assert.equal((await remove(latest)).status, 200);
    assert.equal((await request(`/pemesanan/${latest}`, { token: second })).status, 404);
    const remaining = await list();
    assert.equal(remaining.meta.total, 1);
    assert.equal(remaining.data[0].status_tampil, 'AKTIF');
    assert.equal((await request('/pemesanan', { token: admin })).data[0].booking_id, own);
  });
});
