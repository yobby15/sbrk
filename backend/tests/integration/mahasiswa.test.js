import assert from 'node:assert/strict';
import test from 'node:test';
import { startDummyApi } from '../helpers/dummyApi.js';

test('admin mengelola mahasiswa tanpa mengubah akun admin atau menghapus riwayat', async (t) => {
  const { request, login } = await startDummyApi(t);
  const admin = await login('admin');
  const user = await login('23051204126');
  const adminId = (await request('/auth/me', { token: admin })).data.user_id;
  const list = (token) => request('/mahasiswa', { token });
  const edit = (id, body, token = admin) =>
    request(`/mahasiswa/${id}`, { method: 'PATCH', token, body });
  const remove = (id, token = admin) =>
    request(`/mahasiswa/${id}`, { method: 'DELETE', token });

  assert.equal((await list()).status, 401);
  assert.equal((await list(user)).status, 403);
  const initial = await list(admin);
  assert.equal(initial.meta.total, 2);
  for (const account of initial.data) {
    assert.equal(account.peran, 'USER');
    assert.deepEqual(Object.keys(account).sort(), ['nama', 'peran', 'user_id', 'username']);
  }
  const id = initial.data.find((account) => account.username === '23051204126').user_id;
  assert.equal((await edit(id, { nama: 'X' }, user)).status, 403);
  assert.equal((await remove(id, user)).status, 403);
  assert.equal((await edit(adminId, { nama: 'X' })).status, 404);
  assert.equal((await remove(adminId)).status, 404);
  assert.equal((await remove('abc')).status, 400);
  for (const body of [
    {}, { nama: ' ' }, { nim: '123' }, { password: 'é'.repeat(37) },
    { password: '' }, { peran: 'ADMIN' }, { nama: 'X', token_version: 0 },
  ]) {
    assert.equal((await edit(id, body)).status, 400);
  }

  const account = { nim: '03051204129', nama: 'Uji', password: 'password-uji' };
  const register = () => request('/auth/register', { method: 'POST', token: admin, body: account });
  const newId = (await register()).data.user_id;
  assert.equal((await edit(newId, { nim: '23051204126' })).code, 'NIM_DUPLIKAT');
  const oldToken = await login(account.nim);
  const nim = '03051204128';
  const edited = await edit(newId, { nim, nama: ' Nama Baru ' });
  assert.deepEqual(edited.data, { user_id: newId, username: nim, nama: 'Nama Baru', peran: 'USER' });
  const me = (token) => request('/auth/me', { token });
  assert.equal((await me(oldToken)).status, 401);
  const renamedToken = await login(nim);
  const password = 'baru-12345';
  assert.equal((await edit(newId, { password })).status, 200);
  assert.equal((await me(renamedToken)).status, 401);
  const signIn = (value) =>
    request('/auth/login', { method: 'POST', body: { nim, password: value } });
  assert.equal((await signIn(account.password)).status, 401);
  const newToken = (await signIn(password)).data.token;
  assert.deepEqual((await remove(newId)).data, { user_id: newId, dihapus: true });
  assert.equal((await remove(newId)).status, 404);
  assert.notEqual((await register()).data.user_id, newId);
  assert.equal((await me(newToken)).status, 401);

  const reservation = await request('/pemesanan', {
    method: 'POST', token: user,
    body: {
      ruang_id: 1, tanggal: '2099-02-01', jam_mulai: '08:00', jam_selesai: '09:00',
      keperluan: 'Belajar kelompok',
    },
  });
  assert.equal(reservation.status, 201);
  const blocked = await remove(id);
  assert.equal(blocked.status, 409);
  assert.equal(blocked.code, 'STUDENT_HAS_BOOKINGS');
  assert.equal((await request('/pemesanan', { token: user })).data.length, 1);
});
