export type Role = 'USER' | 'ADMIN'
export type Page = 'catalog' | 'history' | 'admin' | 'students' | 'bookings'
export interface User { user_id: number; username: string; nama: string; peran: Role }
export interface LoginResult { token: string; pengguna: User }

export interface RoomInput {
  kode_ruang: string; nama_ruang: string; gedung: string; lantai: string
  kapasitas: number; fasilitas: string[]; status_aktif: boolean
}
export interface Room extends RoomInput {
  ruang_id: number
  created_at?: string; updated_at?: string // tidak dikirim oleh /ruangan/tersedia
}

export interface TimeWindow { tanggal: string; jam_mulai: string; jam_selesai: string }
export interface RoomFilters { q: string; kapasitas_min: string; fasilitas: string[] }
export interface RoomSearch { time: TimeWindow; filters: RoomFilters }
export interface RoomSchedule {
  ruang_id: number
  tanggal: string
  slot_terisi: Pick<TimeWindow, 'jam_mulai' | 'jam_selesai'>[]
}
export interface BookingInput extends TimeWindow { ruang_id: number; keperluan: string }
export type BookingStatus = 'AKTIF' | 'SELESAI' | 'DIBATALKAN'
export interface Booking extends BookingInput {
  booking_id: number; kode_booking: string
  kode_ruang: string; nama_ruang: string; gedung: string; lantai: string
  status: 'AKTIF' | 'DIBATALKAN'; status_tampil: BookingStatus
  created_at: string; cancelled_at: string | null
}
export interface StudentBooking extends Booking {
  pemesan: Pick<User, 'nama' | 'username'>
}
export type HistoryFilter = 'semua' | 'aktif' | 'selesai' | 'dibatalkan'
export interface HistoryQuery { status: HistoryFilter; dari: string; sampai: string }

export interface FieldError { field: string; message: string }
export interface ApiErrorBody { message: string; code: string; details?: FieldError[] }

export interface NewStudent { nim: string; nama: string; password: string }
