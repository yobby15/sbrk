import bcrypt from 'bcryptjs';
import { env } from '../src/config/env.js';
import { pool } from '../src/config/db.js';

const accounts = [
  {
    username: process.env.SEED_ADMIN_USERNAME || 'admin',
    password: process.env.SEED_ADMIN_PASSWORD || 'Admin#12345',
    nama: 'Administrator Uji',
    peran: 'ADMIN',
  },
  {
    username: process.env.SEED_USER_USERNAME || '23051204126',
    password: process.env.SEED_USER_PASSWORD || 'Mahasiswa#12345',
    nama: 'Mahasiswa Uji',
    peran: 'USER',
  },
];

async function seed() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    for (const account of accounts) {
      const passwordHash = await bcrypt.hash(account.password, env.bcryptRounds);
      const { rowCount } = await client.query(
        `INSERT INTO pengguna (username, password_hash, nama, peran)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (username) DO NOTHING`,
        [account.username, passwordHash, account.nama, account.peran],
      );

      console.log(`${rowCount ? 'dibuat ' : 'dilewati'} akun ${account.username} (${account.peran})`);
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

try {
  await seed();
  console.log('Seeding selesai.');
} catch (error) {
  console.error('Seeding gagal:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
