import type {
  ApiErrorBody, Booking, BookingInput, FieldError, HistoryQuery, LoginResult,
  NewStudent, Room, RoomFilters, RoomInput, RoomSchedule, RoomSearch, StudentBooking, User,
} from '../types'

const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace(/\/+$/, '')
const TOKEN_KEY = 'sbrk_token'

export const session = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export class ApiError extends Error {
  status: number
  code: string
  details: FieldError[]
  constructor(status: number, body: ApiErrorBody) {
    super(body.message)
    this.status = status
    this.code = body.code
    this.details = body.details ?? []
  }
}

export function errorText(error: unknown) {
  if (!(error instanceof ApiError)) return 'Terjadi kesalahan. Silakan coba lagi.'
  return error.details.length ? error.details.map(d => d.message).join(' ') : error.message
}

let onUnauthorized: (message: string) => void = () => {}
export const setUnauthorizedHandler = (handler: (message: string) => void) => { onUnauthorized = handler }

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const token = session.get()
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new ApiError(0, { code: 'NETWORK_ERROR', message: 'Tidak dapat terhubung ke server. Pastikan backend sedang berjalan.' })
  }
  if (response.status === 204) return undefined as T

  const payload = await response.json().catch(() => null)
  if (!response.ok || !payload) {
    const error = new ApiError(response.status, payload?.message ? payload : { code: 'INTERNAL_ERROR', message: 'Terjadi kesalahan pada server.' })
    // Hanya sesi yang tidak valid; INVALID_CREDENTIALS saat login tidak termasuk.
    // Respons terlambat dari token lama diabaikan.
    if (error.code === 'UNAUTHORIZED' && token && token === session.get()) {
      session.clear()
      onUnauthorized(error.message)
    }
    throw error
  }
  return payload as T
}

const data = <T>(path: string, method?: string, body?: unknown) =>
  request<{ data: T }>(path, method, body).then(result => result.data)

function query(values: Record<string, string | string[]>) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(values)) {
    const text = Array.isArray(value) ? value.join(',') : value.trim()
    if (text) params.set(key, text)
  }
  return params.size ? `?${params}` : ''
}

export const api = {
  health: () => request<{ status: 'ok' }>('/health'),
  login: (username: string, password: string) => data<LoginResult>('/auth/login', 'POST', { username, password }),
  logout: () => request<void>('/auth/logout', 'POST'),
  me: () => data<User>('/auth/me'),
  registerStudent: (input: NewStudent) => data<User>('/auth/register', 'POST', input),
  students: () => data<User[]>('/mahasiswa'),
  updateStudent: (id: number, changes: Partial<NewStudent>) => data<User>(`/mahasiswa/${id}`, 'PATCH', changes),
  deleteStudent: (id: number) => data<{ user_id: number; dihapus: boolean }>(`/mahasiswa/${id}`, 'DELETE'),
  rooms: (filters?: RoomFilters, includeInactive = false) =>
    data<Room[]>('/ruangan' + query({ ...filters, termasuk_nonaktif: includeInactive ? 'true' : '' })),
  availableRooms: ({ time, filters }: RoomSearch) =>
    data<Room[]>('/ruangan/tersedia' + query({ ...time, ...filters })),
  room: (id: number) => data<Room>(`/ruangan/${id}`),
  schedule: (id: number, tanggal: string) => data<RoomSchedule>(`/ruangan/${id}/jadwal` + query({ tanggal })),
  createRoom: (input: RoomInput) => data<Room>('/ruangan', 'POST', input),
  updateRoom: (id: number, changes: Partial<RoomInput>) => data<Room>(`/ruangan/${id}`, 'PATCH', changes),
  deleteRoom: (id: number) => data<{ ruang_id: number; dihapus: boolean }>(`/ruangan/${id}`, 'DELETE'),
  bookings: (filters: HistoryQuery) => data<Booking[]>('/pemesanan' + query({ ...filters })),
  booking: (id: number) => data<Booking>(`/pemesanan/${id}`),
  createBooking: (input: BookingInput) => data<Booking>('/pemesanan', 'POST', input),
  cancelBooking: (id: number) => data<Booking>(`/pemesanan/${id}/batal`, 'PATCH'),
  studentBookings: (filters: HistoryQuery) => data<StudentBooking[]>('/admin/pemesanan' + query({ ...filters })),
  newBookings: (after: number) => data<{ total: number }>(`/admin/pemesanan/baru?setelah=${after}`),
  cancelStudentBooking: (id: number) => data<Booking>(`/admin/pemesanan/${id}/batal`, 'PATCH'),
  deleteStudentBooking: (id: number) => data<{ booking_id: number; dihapus: boolean }>(`/admin/pemesanan/${id}`, 'DELETE'),
}
