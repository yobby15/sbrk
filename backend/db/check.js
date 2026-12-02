import { pool } from '../src/config/db.js';

try {
  const { rows } = await pool.query(
    `SELECT current_database() AS db_name,
            current_user     AS db_user,
            current_setting('server_version') AS server_version`,
  );
  const info = rows[0];

  console.log('Koneksi database berhasil.');
  console.log(`Database : ${info.db_name}`);
  console.log(`User     : ${info.db_user}`);
  console.log(`Versi    : ${info.server_version}`);

  const migrations = await pool
    .query('SELECT filename FROM schema_migrations ORDER BY filename')
    .catch((error) => {
      if (error.code === '42P01') return { rows: [] };
      throw error;
    });

  if (!migrations.rows.length) {
    console.log('Migrasi  : belum ada. Jalankan npm run db:migrate.');
  } else {
    console.log(`Migrasi  : ${migrations.rows.map((row) => row.filename).join(', ')}`);
  }
} catch (error) {
  console.error('Koneksi database gagal:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
