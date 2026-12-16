import { pool } from '../src/config/db.js';
import { accounts, rooms, studentUsernames } from '../src/config/seedData.js';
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

    // Contoh DML dari dokumen DBeaver, ditulis ulang untuk PostgreSQL.
    // Relasi dicari lewat kode/username agar tidak bergantung pada nilai ID.
    const { rowCount: bookingCount } = await client.query(`
      INSERT INTO pemesanan
        (kode_booking, user_id, ruang_id, tanggal, jam_mulai, jam_selesai, keperluan, status, created_at)
      SELECT v.kode_booking, u.user_id, r.ruang_id, v.tanggal::date,
             v.jam_mulai::time, v.jam_selesai::time, v.keperluan, v.status, v.created_at::timestamptz
      FROM (VALUES
        ('SBRK-20261210-001', $1::text, 'GKB-101', '2026-12-10', '08:00', '10:00', 'Kuliah Pemrograman Web', 'AKTIF', '2026-12-10 07:15:00+07'),
        ('SBRK-20261210-002', $2::text, 'GKB-101', '2026-12-10', '10:00', '11:30', 'Kuliah Manajemen Proyek', 'AKTIF', '2026-12-10 07:30:00+07'),
        ('SBRK-20261210-003', $1::text, 'RAPAT-1', '2026-12-10', '13:00', '15:00', 'Rapat Koordinasi Himpunan Mahasiswa', 'DIBATALKAN', '2026-12-10 08:00:00+07'),
        ('SBRK-20261211-001', $2::text, 'LAB-TI-1', '2026-12-11', '09:00', '11:00', 'Asistensi Praktikum Big Data', 'AKTIF', '2026-12-11 10:00:00+07')
      ) AS v(kode_booking, username, kode_ruang, tanggal, jam_mulai, jam_selesai, keperluan, status, created_at)
      JOIN pengguna u ON u.username = v.username
      JOIN ruangan r ON r.kode_ruang = v.kode_ruang
      ON CONFLICT (kode_booking) DO NOTHING
    `, [studentUsernames.sairi, studentUsernames.husaini]);
    console.log(`${bookingCount ? 'dibuat ' : 'dilewati '} ${bookingCount} booking contoh`);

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
