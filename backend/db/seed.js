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

const rooms = [
  {
    kode_ruang: 'GKB-101',
    nama_ruang: 'Ruang Kuliah 101',
    gedung: 'GKB',
    lantai: '1',
    kapasitas: 40,
    fasilitas: ['AC', 'Proyektor', 'Papan Tulis'],
  },
  {
    kode_ruang: 'GKB-102',
    nama_ruang: 'Ruang Kuliah 102',
    gedung: 'GKB',
    lantai: '1',
    kapasitas: 40,
    fasilitas: ['AC', 'Proyektor', 'Papan Tulis'],
  },
  {
    kode_ruang: 'GKB-201',
    nama_ruang: 'Ruang Kuliah 201',
    gedung: 'GKB',
    lantai: '2',
    kapasitas: 30,
    fasilitas: ['AC', 'Papan Tulis'],
  },
  {
    kode_ruang: 'GKB-202',
    nama_ruang: 'Ruang Kuliah 202',
    gedung: 'GKB',
    lantai: '2',
    kapasitas: 30,
    fasilitas: ['AC', 'Proyektor'],
  },
  {
    kode_ruang: 'LAB-TI-1',
    nama_ruang: 'Laboratorium Teknik Informatika 1',
    gedung: 'Gedung Laboratorium',
    lantai: '3',
    kapasitas: 25,
    fasilitas: ['AC', 'Proyektor', 'Stopkontak', 'Papan Tulis'],
  },
  {
    kode_ruang: 'LAB-TI-2',
    nama_ruang: 'Laboratorium Teknik Informatika 2',
    gedung: 'Gedung Laboratorium',
    lantai: '3',
    kapasitas: 25,
    fasilitas: ['AC', 'Proyektor', 'Stopkontak'],
  },
  {
    kode_ruang: 'AUD-1',
    nama_ruang: 'Auditorium Lantai 1',
    gedung: 'Gedung Serbaguna',
    lantai: '1',
    kapasitas: 120,
    fasilitas: ['AC', 'Proyektor', 'Sound System'],
  },
  {
    kode_ruang: 'RAPAT-1',
    nama_ruang: 'Ruang Rapat Fakultas',
    gedung: 'Gedung Dekanat',
    lantai: '2',
    kapasitas: 16,
    fasilitas: ['AC', 'TV', 'Papan Tulis'],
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
