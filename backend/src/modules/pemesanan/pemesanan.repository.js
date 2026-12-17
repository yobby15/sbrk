import { query } from '../../config/db.js';
import { dateKey } from '../../utils/time.js';

export { withTransaction } from '../../config/db.js';

const ACTIVE_BOOKING = `p.status = 'AKTIF'
  AND (p.tanggal + p.jam_selesai) >= (now() AT TIME ZONE 'Asia/Jakarta')`;

const BOOKING_FIELDS = `
  p.booking_id, p.kode_booking, p.user_id, p.ruang_id,
  r.kode_ruang, r.nama_ruang, r.gedung, r.lantai,
  p.tanggal, p.jam_mulai, p.jam_selesai, p.keperluan,
  p.status, p.created_at, p.cancelled_at,
  CASE
    WHEN p.status = 'DIBATALKAN' THEN 'DIBATALKAN'
    WHEN (p.tanggal + p.jam_selesai) < (now() AT TIME ZONE 'Asia/Jakarta') THEN 'SELESAI'
    ELSE 'AKTIF'
  END AS status_tampil`;
const BOOKING_FROM = `
  FROM pemesanan p
  JOIN ruangan r ON r.ruang_id = p.ruang_id
`;
const BOOKING_SELECT = `SELECT ${BOOKING_FIELDS} ${BOOKING_FROM}`;

export async function lockRoomDate(client, ruangId, tanggal) {
  // Menyerialkan request pada ruang dan tanggal yang sama.
  await client.query('SELECT pg_advisory_xact_lock($1::int, $2::int)', [ruangId, dateKey(tanggal)]);
}

export async function lockAndCountActive(client, userId) {
  // Kunci bigint terpisah dari pasangan int untuk ruang/tanggal. Hitung setelah
  // kunci didapat agar transaksi sebelumnya sudah terlihat pada READ COMMITTED.
  await client.query('SELECT pg_advisory_xact_lock($1::bigint)', [userId]);
  const { rows } = await client.query(
    `SELECT COUNT(*)::int AS total
     FROM pemesanan p
     WHERE p.user_id = $1 AND ${ACTIVE_BOOKING}`,
    [userId],
  );
  return rows[0].total;
}

export async function findOccupiedSlots(ruangId, tanggal) {
  const { rows } = await query(
    `SELECT p.jam_mulai, p.jam_selesai
     FROM pemesanan p
     WHERE p.ruang_id = $1 AND p.tanggal = $2::date AND ${ACTIVE_BOOKING}
     ORDER BY p.jam_mulai`,
    [ruangId, tanggal],
  );
  return rows;
}

export async function findConflict(client, { ruang_id, tanggal, jam_mulai, jam_selesai }) {
  const { rows } = await client.query(
    `SELECT booking_id
     FROM pemesanan
     WHERE ruang_id = $1
       AND tanggal = $2::date
       AND status = 'AKTIF'
       AND jam_mulai < $4::time
       AND jam_selesai > $3::time
     LIMIT 1`,
    [ruang_id, tanggal, jam_mulai, jam_selesai],
  );

  return rows[0];
}

export async function insert(client, booking) {
  const { rows } = await client.query(
    `INSERT INTO pemesanan
       (kode_booking, user_id, ruang_id, tanggal, jam_mulai, jam_selesai, keperluan, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'AKTIF')
     ON CONFLICT (kode_booking) DO NOTHING
     RETURNING booking_id, kode_booking, user_id, ruang_id, tanggal, jam_mulai,
               jam_selesai, keperluan, status, created_at, cancelled_at`,
    [
      booking.kode_booking,
      booking.user_id,
      booking.ruang_id,
      booking.tanggal,
      booking.jam_mulai,
      booking.jam_selesai,
      booking.keperluan,
    ],
  );

  return rows[0];
}

function bookingFilters({ status, dari, sampai }, params) {
  const where = [];

  if (status === 'dibatalkan') {
    where.push("p.status = 'DIBATALKAN'");
  } else if (status === 'aktif') {
    where.push(ACTIVE_BOOKING);
  } else if (status === 'selesai') {
    where.push(
      "p.status = 'AKTIF' AND (p.tanggal + p.jam_selesai) < (now() AT TIME ZONE 'Asia/Jakarta')",
    );
  }

  if (dari) {
    params.push(dari);
    where.push(`p.tanggal >= $${params.length}::date`);
  }

  if (sampai) {
    params.push(sampai);
    where.push(`p.tanggal <= $${params.length}::date`);
  }

  return where;
}

export async function findByUser(userId, filters) {
  const params = [userId];
  const where = ['p.user_id = $1', ...bookingFilters(filters, params)];
  const { rows } = await query(
    `${BOOKING_SELECT}
     WHERE ${where.join(' AND ')}
     ORDER BY p.tanggal DESC, p.jam_mulai DESC, p.booking_id DESC`,
    params,
  );

  return rows;
}

export async function findStudentBookings(filters) {
  const params = [];
  const where = ["u.peran = 'USER'", ...bookingFilters(filters, params)];
  const { rows } = await query(
    `SELECT ${BOOKING_FIELDS}, u.nama, u.username
     ${BOOKING_FROM}
     JOIN pengguna u ON u.user_id = p.user_id
     WHERE ${where.join(' AND ')}
     ORDER BY p.booking_id DESC`,
    params,
  );
  return rows;
}

export async function countNewBookings(after) {
  const { rows } = await query(
    `SELECT COUNT(*)::int AS total
     FROM pemesanan p
     JOIN pengguna u ON u.user_id = p.user_id
     WHERE u.peran = 'USER' AND p.booking_id > $1 AND ${ACTIVE_BOOKING}`,
    [after],
  );
  return rows[0].total;
}

export async function findByIdForUser(bookingId, userId) {
  const { rows } = await query(
    `${BOOKING_SELECT}
     WHERE p.booking_id = $1
       AND p.user_id = $2`,
    [bookingId, userId],
  );

  return rows[0];
}

export async function findForUpdate(client, bookingId) {
  const { rows } = await client.query(
    `SELECT ${BOOKING_FIELDS}, u.peran AS peran_pemesan,
            ((p.tanggal + p.jam_mulai) <= (now() AT TIME ZONE 'Asia/Jakarta')) AS sudah_mulai
     ${BOOKING_FROM}
     JOIN pengguna u ON u.user_id = p.user_id
     WHERE p.booking_id = $1
     FOR UPDATE OF p`,
    [bookingId],
  );

  return rows[0];
}

export async function cancel(client, bookingId) {
  const { rows } = await client.query(
    `UPDATE pemesanan
     SET status = 'DIBATALKAN', cancelled_at = now()
     WHERE booking_id = $1
       AND status = 'AKTIF'
     RETURNING booking_id, status, cancelled_at`,
    [bookingId],
  );

  return rows[0];
}

export async function remove(client, bookingId) {
  await client.query('DELETE FROM pemesanan WHERE booking_id = $1', [bookingId]);
}
