import { query } from '../../config/db.js';

export async function findAll({ q, kapasitasMin, fasilitas, termasukNonaktif }) {
  const params = [];
  const where = [];

  if (!termasukNonaktif) {
    where.push('status_aktif = true');
  }

  if (q) {
    params.push(`%${q}%`);
    const index = params.length;
    where.push(
      `(kode_ruang ILIKE $${index} OR nama_ruang ILIKE $${index} OR gedung ILIKE $${index})`,
    );
  }

  if (kapasitasMin > 0) {
    params.push(kapasitasMin);
    where.push(`kapasitas >= $${params.length}`);
  }

  if (fasilitas.length) {
    params.push(fasilitas);
    where.push(`fasilitas @> $${params.length}::text[]`);
  }

  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const { rows } = await query(
    `SELECT ruang_id, kode_ruang, nama_ruang, gedung, lantai, kapasitas,
            fasilitas, status_aktif, created_at, updated_at
     FROM ruangan
     ${clause}
     ORDER BY kode_ruang ASC`,
    params,
  );

  return rows;
}

export async function findById(ruangId) {
  const { rows } = await query(
    `SELECT ruang_id, kode_ruang, nama_ruang, gedung, lantai, kapasitas,
            fasilitas, status_aktif, created_at, updated_at
     FROM ruangan
     WHERE ruang_id = $1`,
    [ruangId],
  );

  return rows[0];
}

export async function create(input) {
  const { rows } = await query(
    `INSERT INTO ruangan
       (kode_ruang, nama_ruang, gedung, lantai, kapasitas, fasilitas, status_aktif)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING ruang_id, kode_ruang, nama_ruang, gedung, lantai, kapasitas,
               fasilitas, status_aktif, created_at, updated_at`,
    [
      input.kode_ruang,
      input.nama_ruang,
      input.gedung,
      input.lantai,
      input.kapasitas,
      input.fasilitas,
      input.status_aktif,
    ],
  );

  return rows[0];
}

export async function update(ruangId, changes) {
  const columns = Object.keys(changes);
  const params = columns.map((column) => changes[column]);
  const setters = columns.map((column, index) => `${column} = $${index + 1}`);
  params.push(ruangId);

  const { rows } = await query(
    `UPDATE ruangan
     SET ${setters.join(', ')}, updated_at = now()
     WHERE ruang_id = $${params.length}
     RETURNING ruang_id, kode_ruang, nama_ruang, gedung, lantai, kapasitas,
               fasilitas, status_aktif, created_at, updated_at`,
    params,
  );

  return rows[0];
}

export async function remove(ruangId) {
  const { rows } = await query(
    'DELETE FROM ruangan WHERE ruang_id = $1 RETURNING ruang_id',
    [ruangId],
  );

  return rows[0];
}

export async function findByIdForUpdate(client, ruangId) {
  const { rows } = await client.query(
    `SELECT ruang_id, kode_ruang, nama_ruang, gedung, lantai, kapasitas,
            fasilitas, status_aktif
     FROM ruangan
     WHERE ruang_id = $1
     FOR SHARE`,
    [ruangId],
  );

  return rows[0];
}

export async function findAvailable({ tanggal, jamMulai, jamSelesai, q, kapasitasMin, fasilitas }) {
  const params = [tanggal, jamMulai, jamSelesai];
  const where = [
    'r.status_aktif = true',
    `NOT EXISTS (
       SELECT 1
       FROM pemesanan p
       WHERE p.ruang_id = r.ruang_id
         AND p.tanggal = $1::date
         AND p.status = 'AKTIF'
         AND p.jam_mulai < $3::time
         AND p.jam_selesai > $2::time
     )`,
  ];

  if (q) {
    params.push(`%${q}%`);
    const index = params.length;
    where.push(
      `(r.kode_ruang ILIKE $${index} OR r.nama_ruang ILIKE $${index} OR r.gedung ILIKE $${index})`,
    );
  }

  if (kapasitasMin > 0) {
    params.push(kapasitasMin);
    where.push(`r.kapasitas >= $${params.length}`);
  }

  if (fasilitas.length) {
    params.push(fasilitas);
    where.push(`r.fasilitas @> $${params.length}::text[]`);
  }

  const { rows } = await query(
    `SELECT r.ruang_id, r.kode_ruang, r.nama_ruang, r.gedung, r.lantai,
            r.kapasitas, r.fasilitas, r.status_aktif
     FROM ruangan r
     WHERE ${where.join(' AND ')}
     ORDER BY r.kode_ruang ASC`,
    params,
  );

  return rows;
}
