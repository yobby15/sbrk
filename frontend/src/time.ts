import type { Booking, TimeWindow } from './types'

const dateInJakarta = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' })
export const todayInJakarta = () => dateInJakarta.format(new Date())
export const displayDate = (value: string) =>
  new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })

function startsInFuture({ tanggal, jam_mulai }: TimeWindow) {
  return Date.parse(`${tanggal}T${jam_mulai}+07:00`) > Date.now()
}

export function defaultTime(): TimeWindow {
  const time = { tanggal: todayInJakarta(), jam_mulai: '08:00', jam_selesai: '10:00' }
  if (!startsInFuture(time)) time.tanggal = dateInJakarta.format(Date.now() + 86400000)
  return time
}

function minutes(value: string) {
  const [hour, minute] = value.split(':').map(Number)
  return hour * 60 + minute
}

export function timeError(time: TimeWindow) {
  if (!time.tanggal || !time.jam_mulai || !time.jam_selesai) return 'Lengkapi tanggal dan jam pemesanan.'
  if (!startsInFuture(time)) return 'Pilih waktu mulai yang belum lewat (WIB).'
  const duration = minutes(time.jam_selesai) - minutes(time.jam_mulai)
  if (duration <= 0) return 'Jam selesai harus setelah jam mulai.'
  if (duration > 120) return 'Durasi pemesanan maksimal 2 jam per sesi.'
  return ''
}

export const canCancel = (booking: Booking) => booking.status_tampil === 'AKTIF' && startsInFuture(booking)
