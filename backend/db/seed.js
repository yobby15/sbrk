import { pool } from '../src/config/db.js';
import { accounts, rooms } from '../src/config/seedData.js';
import { hashPassword } from '../src/utils/password.js';

async function seed() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    for (const account of accounts) {
      const passwordHash = await hashPassword(account.password);
      const { rowCount } = await client.query(
        `INSERT INTO pengguna (username, password_hash, nama, peran)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (username) DO NOTHING`,
        [account.username, passwordHash, account.nama, account.peran],
      );

      console.log(`${rowCount ? 'dibuat ' : 'dilewati'} akun ${account.username} (${account.peran})`);
    }

    for (const room of rooms) {
      const { rowCount } = await client.query(
        `INSERT INTO ruangan
           (kode_ruang, nama_ruang, gedung, lantai, kapasitas, fasilitas)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (kode_ruang) DO NOTHING`,
        [
          room.kode_ruang,
          room.nama_ruang,
          room.gedung,
          room.lantai,
          room.kapasitas,
          room.fasilitas,
        ],
      );

      console.log(`${rowCount ? 'dibuat ' : 'dilewati'} ruangan ${room.kode_ruang}`);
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
