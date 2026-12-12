import bcrypt from 'bcryptjs';
import { env } from '../src/config/env.js';
import { pool } from '../src/config/db.js';

const accounts = [
  {
    username: process.env.SEED_ADMIN_USERNAME || 'admin_tu',
    password: process.env.SEED_ADMIN_PASSWORD || 'Admin#12345',
    nama: 'Admin Bagian Tata Usaha',
    peran: 'ADMIN',
  },
  {
    username: process.env.SEED_USER_USERNAME || 'sairi_mhs',
    password: process.env.SEED_USER_PASSWORD || 'Mahasiswa#12345',
    nama: 'Muhammad Gus Sairi',
    peran: 'USER',
  },
  {
    username: process.env.SEED_USER_2_USERNAME || 'husaini_mhs',
    password: process.env.SEED_USER_2_PASSWORD || 'Mahasiswa#12345',
    nama: 'Muhammad Husaini Rahmatulloh',
    peran: 'USER',
  },
];

const rooms = [
  {
    kode_ruang: 'GKB-101',
    nama_ruang: 'Ruang Kuliah 101',
    gedung: 'GKB',
    lantai: 'Lantai 1',
    kapasitas: 40,
    fasilitas: ['AC', 'Proyektor', 'Papan Tulis'],
  },
  {
    kode_ruang: 'GKB-102',
    nama_ruang: 'Ruang Kuliah 102',
    gedung: 'GKB',
    lantai: 'Lantai 1',
    kapasitas: 40,
    fasilitas: ['AC', 'Proyektor', 'Papan Tulis'],
  },
  {
    kode_ruang: 'GKB-201',
    nama_ruang: 'Ruang Kuliah 201',
    gedung: 'GKB',
    lantai: 'Lantai 2',
    kapasitas: 30,
    fasilitas: ['AC', 'Papan Tulis'],
  },
  {
    kode_ruang: 'GKB-202',
    nama_ruang: 'Ruang Kuliah 202',
    gedung: 'GKB',
    lantai: 'Lantai 2',
    kapasitas: 30,
    fasilitas: ['AC', 'Proyektor'],
  },
  {
    kode_ruang: 'LAB-TI-1',
    nama_ruang: 'Laboratorium Teknik Informatika 1',
    gedung: 'Gedung Laboratorium',
    lantai: 'Lantai 3',
    kapasitas: 25,
    fasilitas: ['AC', 'Proyektor', 'Stopkontak', 'Papan Tulis'],
  },
  {
    kode_ruang: 'LAB-TI-2',
    nama_ruang: 'Laboratorium Teknik Informatika 2',
    gedung: 'Gedung Laboratorium',
    lantai: 'Lantai 3',
    kapasitas: 25,
    fasilitas: ['AC', 'Proyektor', 'Stopkontak'],
  },
  {
    kode_ruang: 'AUD-1',
    nama_ruang: 'Auditorium',
    gedung: 'Gedung Serbaguna',
    lantai: 'Lantai 1',
    kapasitas: 120,
    fasilitas: ['AC', 'Proyektor', 'Sound System'],
  },
  {
    kode_ruang: 'RAPAT-1',
    nama_ruang: 'Ruang Rapat Fakultas',
    gedung: 'Gedung Dekanat',
    lantai: 'Lantai 2',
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

    // Contoh DML dari dokumen DBeaver, ditulis ulang untuk PostgreSQL.
    // Relasi dicari lewat kode/username, bukan mengandalkan ID seed tertentu.
    await client.query(`
      INSERT INTO pemesanan
        (kode_booking, user_id, ruang_id, tanggal, jam_mulai, jam_selesai, keperluan, status, created_at)
      SELECT v.kode_booking, u.user_id, r.ruang_id, v.tanggal::date,
             v.jam_mulai::time, v.jam_selesai::time, v.keperluan, v.status, v.created_at::timestamptz
      FROM (VALUES
        ('SBRK-20261210-001', 'sairi_mhs', 'GKB-101', '2026-12-10', '08:00', '10:00', 'Kuliah Pemrograman Web', 'AKTIF', '2026-12-10 07:15:00+07'),
        ('SBRK-20261210-002', 'husaini_mhs', 'GKB-101', '2026-12-10', '10:00', '11:30', 'Kuliah Manajemen Proyek', 'AKTIF', '2026-12-10 07:30:00+07'),
        ('SBRK-20261210-003', 'sairi_mhs', 'RAPAT-1', '2026-12-10', '13:00', '15:00', 'Rapat Koordinasi Himpunan Mahasiswa', 'DIBATALKAN', '2026-12-10 08:00:00+07'),
        ('SBRK-20261211-001', 'husaini_mhs', 'LAB-TI-1', '2026-12-11', '09:00', '11:00', 'Asistensi Praktikum Big Data', 'AKTIF', '2026-12-11 10:00:00+07')
      ) AS v(kode_booking, username, kode_ruang, tanggal, jam_mulai, jam_selesai, keperluan, status, created_at)
      JOIN pengguna u ON u.username = v.username
      JOIN ruangan r ON r.kode_ruang = v.kode_ruang
      ON CONFLICT (kode_booking) DO NOTHING
    `);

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
