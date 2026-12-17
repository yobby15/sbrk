import { displayDate } from '../time'
import type { Booking } from '../types'
import { KeyValue } from './UI'

export default function BookingDetails({ booking, name }: { booking: Booking; name?: string }) {
  return <div className="grid gap-3">
    {!name && <KeyValue label="Kode pemesanan" value={booking.kode_booking} />}
    <KeyValue label="Nama ruang" value={booking.nama_ruang} />
    <KeyValue label="Lokasi" value={`${booking.gedung}, ${booking.lantai}`} />
    {name && <>
      <KeyValue label="Tanggal" value={displayDate(booking.tanggal)} />
      <KeyValue label="Jam" value={`${booking.jam_mulai} – ${booking.jam_selesai} WIB`} />
      <KeyValue label="Pemesan" value={name} />
    </>}
    <KeyValue label="Keperluan" value={booking.keperluan} />
  </div>
}
