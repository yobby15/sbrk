import type { ApiErrorBody, Booking, BookingInput, FieldError, HistoryFilter, LoginResult, NewStudent, Room, RoomInput, TimeWindow, User } from '../types'

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api'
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
  if (!response.ok) {
    const error = new ApiError(response.status, payload ?? { code: 'INTERNAL_ERROR', message: 'Terjadi kesalahan pada server.' })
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

const data = <T>(promise: Promise<{ data: T }>) => promise.then(result => result.data)

export const api = {
  login: (username: string, password: string) => data(request<{ data: LoginResult }>('/auth/login', 'POST', { username, password })),
  logout: () => request<void>('/auth/logout', 'POST'),
  registerStudent: (input: NewStudent) => data(request<{ data: User }>('/auth/register', 'POST', input)),
  me: () => data(request<{ data: User }>('/auth/me')),
  allRooms: () => data(request<{ data: Room[] }>('/ruangan?termasuk_nonaktif=true')),
  availableRooms: (window: TimeWindow) => data(request<{ data: Room[] }>(`/ruangan/tersedia?${new URLSearchParams({ ...window })}`)),
  createRoom: (input: RoomInput) => data(request<{ data: Room }>('/ruangan', 'POST', input)),
  updateRoom: (id: number, changes: Partial<RoomInput>) => data(request<{ data: Room }>(`/ruangan/${id}`, 'PATCH', changes)),
  bookings: (status: HistoryFilter) => data(request<{ data: Booking[] }>(`/pemesanan?status=${status}`)),
  createBooking: (input: BookingInput) => data(request<{ data: Booking }>('/pemesanan', 'POST', input)),
  cancelBooking: (id: number) => data(request<{ data: Booking }>(`/pemesanan/${id}/batal`, 'PATCH')),
}
