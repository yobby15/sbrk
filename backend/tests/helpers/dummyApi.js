import assert from 'node:assert/strict';
import { once } from 'node:events';

// node --test menjalankan setiap file uji di proses sendiri.
export async function startDummyApi(t) {
  process.argv.push('--dummy');
  Object.assign(process.env, {
    NODE_ENV: 'test',
    BCRYPT_ROUNDS: '4',
    JWT_EXPIRES_IN: '8h',
    SEED_ADMIN_USERNAME: 'admin',
    SEED_ADMIN_PASSWORD: 'password-uji',
    SEED_USER_USERNAME: '23051204126',
    SEED_USER_PASSWORD: 'password-uji',
  });
  const { default: app } = await import('../../src/app.js');
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}/api`;

  async function request(path, { method = 'GET', token, body } = {}) {
    const headers = {};
    if (token) headers.authorization = `Bearer ${token}`;
    if (body) headers['content-type'] = 'application/json';
    const response = await fetch(base + path, { method, headers, body: JSON.stringify(body) });
    const payload = response.status === 204 ? {} : await response.json();
    return { ...payload, status: response.status };
  }

  async function login(username) {
    const result = await request('/auth/login', {
      method: 'POST',
      body: { username, password: 'password-uji' },
    });
    assert.equal(result.status, 200);
    return result.data.token;
  }

  return { request, login };
}
