import test from 'node:test';
import assert from 'node:assert/strict';

process.env.DATABASE_URL ||= 'postgresql://test:test@localhost:5432/sbrk_test';
process.env.JWT_SECRET ||= 'test-secret-yang-panjangnya-minimal-32-karakter';

const { createAccessToken, verifyAccessToken } = await import('../../src/utils/token.js');

test('token akses menyimpan subjek, peran, dan versi token', () => {
  const token = createAccessToken({
    user_id: 7,
    peran: 'ADMIN',
    token_version: 3,
  });
  const payload = verifyAccessToken(token);

  assert.equal(payload.sub, '7');
  assert.equal(payload.peran, 'ADMIN');
  assert.equal(payload.tv, 3);
  assert.ok(payload.exp > payload.iat);
});

test('token yang dimodifikasi ditolak', () => {
  const token = createAccessToken({ user_id: 7, peran: 'USER', token_version: 0 });
  assert.throws(() => verifyAccessToken(`${token}x`));
});
