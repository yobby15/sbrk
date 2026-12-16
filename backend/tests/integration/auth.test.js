import test from 'node:test';
import assert from 'node:assert/strict';
import { startDummyApi } from '../helpers/dummyApi.js';

test('hanya admin dapat mendaftarkan NIM unik dan mahasiswa baru bisa login', async (t) => {
  const { request, login } = await startDummyApi(t);
  const admin = await login('admin');
  const student = await login('23051204126');
  const account = { nim: '03051204127', nama: ' Mahasiswa Baru ', password: 'rahasia-uji' };
  const register = (token, body = account) =>
    request('/auth/register', { method: 'POST', token, body });

  assert.equal((await register()).status, 401);
  assert.equal((await register(student)).status, 403);
  for (const invalid of [
    { nim: 'salah' }, { nama: ' ' }, { password: 'abc' },
    { password: 'é'.repeat(37) }, { peran: 'ADMIN' },
  ]) {
    const result = await register(admin, { ...account, ...invalid });
    assert.equal(result.status, 400);
    assert.equal(result.details[0].field, Object.keys(invalid)[0]);
  }

  const results = await Promise.all([register(admin), register(admin)]);
  assert.deepEqual(results.map((result) => result.status).sort(), [201, 409]);
  assert.equal(results.find((result) => result.status === 409).code, 'NIM_DUPLIKAT');
  const { data } = results.find((result) => result.status === 201);
  assert.ok(data.user_id > 0);
  assert.deepEqual(data, {
    user_id: data.user_id, username: account.nim, nama: 'Mahasiswa Baru', peran: 'USER',
  });

  const signIn = (password) =>
    request('/auth/login', { method: 'POST', body: { nim: account.nim, password } });
  assert.equal((await signIn('password-salah')).status, 401);
  const session = await signIn(account.password);
  assert.equal(session.status, 200);
  assert.deepEqual(session.data.pengguna, data);
  const token = session.data.token;
  assert.equal((await register(token)).status, 403);
  assert.equal((await request('/auth/logout', { method: 'POST', token })).status, 204);
  assert.equal((await request('/auth/me', { token })).status, 401);
});
