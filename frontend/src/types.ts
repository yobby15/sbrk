export type Role = 'USER' | 'ADMIN'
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
export interface BookingInput extends TimeWindow { ruang_id: number; keperluan: string }
export type BookingStatus = 'AKTIF' | 'SELESAI' | 'DIBATALKAN'
export interface Booking extends BookingInput {
  booking_id: number; kode_booking: string
  kode_ruang: string; nama_ruang: string; gedung: string; lantai: string
  status: 'AKTIF' | 'DIBATALKAN'; status_tampil: BookingStatus
  created_at: string; cancelled_at: string | null
}
export type HistoryFilter = 'semua' | 'aktif' | 'selesai' | 'dibatalkan'

export interface FieldError { field: string; message: string }
export interface ApiErrorBody { message: string; code: string; details?: FieldError[] }

export interface NewStudent { nim: string; nama: string; password: string }
