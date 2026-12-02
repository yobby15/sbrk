import { formatTime } from '../../utils/time.js';

export function serializeBooking(row) {
  if (!row) return null;

  const statusTampil =
    row.status_tampil ??
    (row.status === 'DIBATALKAN' ? 'DIBATALKAN' : 'AKTIF');

  return {
    booking_id: row.booking_id,
    kode_booking: row.kode_booking,
    ruang_id: row.ruang_id,
    kode_ruang: row.kode_ruang,
    nama_ruang: row.nama_ruang,
    gedung: row.gedung,
    lantai: row.lantai,
    tanggal: row.tanggal,
    jam_mulai: formatTime(row.jam_mulai),
    jam_selesai: formatTime(row.jam_selesai),
    keperluan: row.keperluan,
    status: row.status,
    status_tampil: statusTampil,
    created_at: row.created_at,
    cancelled_at: row.cancelled_at,
  };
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
