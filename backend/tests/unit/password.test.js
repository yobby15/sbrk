import test from 'node:test';
import assert from 'node:assert/strict';

process.env.DATABASE_URL ||= 'postgresql://test:test@localhost:5432/sbrk_test';
process.env.JWT_SECRET ||= 'test-secret-yang-panjangnya-minimal-32-karakter';

const { hashPassword, verifyPassword } = await import('../../src/utils/password.js');

test('password di-hash dan dapat diverifikasi', async () => {
  const hash = await hashPassword('rahasia123');

  assert.notEqual(hash, 'rahasia123');
  assert.equal(await verifyPassword('rahasia123', hash), true);
  assert.equal(await verifyPassword('salah', hash), false);
});
