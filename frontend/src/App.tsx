import { useEffect, useState } from 'react'
import type { ButtonHTMLAttributes, FormEvent, ReactNode } from 'react'
import Sidebar from './components/Sidebar'
import { Icon } from './components/Icons'
import RoomCard, { FacilityChips, RoomLocation } from './components/RoomCard'
import { useLoad } from './hooks/useLoad'
import { ApiError, api, errorText, session, setUnauthorizedHandler } from './services/api'
import type { Booking, BookingStatus, HistoryFilter, Room, TimeWindow, User } from './types'

type Page = 'login' | 'catalog' | 'book' | 'done' | 'failed' | 'history' | 'admin' | 'room-form' | 'student-form'
const todayInJakarta = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
const toDisplayDate = (value: string) => value ? new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : ''
const canCancel = (b: Booking) => b.status_tampil === 'AKTIF' && new Date(`${b.tanggal}T${b.jam_mulai}:00+07:00`).getTime() > Date.now()
const statusLabel: Record<BookingStatus, string> = { AKTIF: 'Aktif', SELESAI: 'Selesai', DIBATALKAN: 'Dibatalkan' }
const statusStyle: Record<BookingStatus, string> = { AKTIF: 'bg-success', SELESAI: 'bg-muted', DIBATALKAN: 'bg-danger' }
const historyFilters: [HistoryFilter, string][] = [['semua', 'Semua'], ['aktif', 'Aktif'], ['selesai', 'Selesai'], ['dibatalkan', 'Dibatalkan']]
const emptyStudent = { nim: '', nama: '', password: '', confirm: '' }
const emptyForm = { kode: '', name: '', building: '', floor: 'Lantai 1', capacity: '40', facilities: [] as string[], active: false }

function Notice({ children, onRetry }: { children: ReactNode; onRetry?: () => void }) {
  return <div role={onRetry ? 'alert' : 'status'} className="mt-5 rounded-xl bg-white p-6 text-center text-sm text-muted">{children}{onRetry && <button type="button" onClick={onRetry} className="ml-2 font-bold text-primary hover:underline">Coba lagi</button>}</div>
}
function ErrorText({ children }: { children: ReactNode }) {
  return children ? <p role="alert" className="rounded-[10px] bg-red-50 p-3 text-sm text-danger">{children}</p> : null
}

function Button({ children, variant = 'primary', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary'|'line'|'plain'|'danger' }) {
  const styles = { primary: 'border-primary bg-primary text-white hover:bg-blue-700', line: 'border-primary bg-white text-primary hover:bg-tint', plain: 'border-line bg-white text-navy hover:bg-slate-50', danger: 'border-danger bg-danger text-white hover:bg-red-700' }
  return (
    <button
      {...props}
      data-variant={variant}
      style={{ color: variant === 'primary' || variant === 'danger' ? '#ffffff' : variant === 'line' ? '#2563eb' : '#0f172a', ...props.style }}
      className={`flex min-h-[48px] items-center justify-center gap-2 rounded-[10px] border px-4 py-3 text-sm font-bold transition-colors disabled:border-[#d1d1d6] disabled:bg-[#d1d1d6] disabled:text-white ${styles[variant]} ${props.className ?? ''}`}
    >
      {children}
    </button>
  )
}
function KeyValue({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between gap-3 text-sm text-ink"><span className="text-[#5b667c]">{label}</span><b className="text-right font-semibold">{value}</b></div>
}
function Modal({ title, description, confirmText, danger, onClose, onConfirm, busy, error, children }: { title: string; description?: string; confirmText: string; danger?: boolean; onClose: () => void; onConfirm: () => void; busy?: boolean; error?: string; children?: ReactNode }) {
  return <div className="dialog-backdrop fixed inset-0 z-50 grid place-items-center p-4" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}><section role="dialog" aria-modal="true" aria-labelledby="dialog-title" className="w-full max-w-md rounded-[24px] bg-white p-7 text-ink shadow-2xl">
    <div className="mb-4 flex justify-center"><Icon name={danger ? 'danger' : 'exit'} className="h-16 w-16" /></div><h2 id="dialog-title" className="text-center text-xl font-bold">{title}</h2>{description && <p className="mt-2 text-center text-sm leading-relaxed text-muted">{description}</p>}{children && <div className="mt-5 space-y-3">{children}</div>}
    {error && <div className="mt-4"><ErrorText>{error}</ErrorText></div>}<div className="mt-6 flex gap-3"><Button variant="line" className="flex-1" onClick={onClose}>Batal</Button><Button variant={danger ? 'danger' : 'primary'} className="flex-1" disabled={busy} onClick={onConfirm}>{confirmText}</Button></div>
  </section></div>
}
function AuthPage({ notice, onLogin }: { notice: string; onLogin: (user: User) => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(notice)
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError('')
    try {
      const result = await api.login(username.trim(), password)
      session.set(result.token)
      onLogin(result.pengguna)
    } catch (err) { setError(errorText(err)); setBusy(false) }
  }
  return <div className="grid min-h-screen bg-white md:grid-cols-[1.18fr_1fr]">
    <div className="h-[34vh] overflow-hidden md:h-screen"><img src="/assets/hero.png" alt="Ilustrasi SBRK" className="h-full w-full object-cover" /></div>
    <form onSubmit={submit} className="mx-auto grid w-[min(478px,calc(100%-48px))] content-center gap-5 py-10 md:py-0">
      <div><h1 className="text-3xl font-bold md:text-4xl">Selamat Datang!</h1><p className="mt-2 max-w-[420px] text-base leading-relaxed text-muted md:text-xl">Masuk untuk melakukan pemesanan ruang kelas</p></div>
      <label className="grid gap-2 text-base font-medium md:text-lg">Username<input required minLength={3} maxLength={50} value={username} onChange={e => setUsername(e.target.value)} placeholder="Masukkan username" autoComplete="username" className="h-14 rounded-[14px] border-[1.5px] border-line px-5 text-base font-normal" /></label>
      <label className="grid gap-2 text-base font-medium md:text-lg">Password<input required minLength={6} maxLength={72} type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Masukkan password" autoComplete="current-password" className="h-14 rounded-[14px] border-[1.5px] border-line px-5 text-base font-normal" /></label>
      <ErrorText>{error}</ErrorText>
      <Button type="submit" disabled={busy || !username.trim() || !password} className="mt-1 min-h-[58px] rounded-[14px] text-lg">Masuk</Button>
      <p className="text-center text-sm text-muted">Belum punya akun? Hubungi admin.</p>
    </form>
  </div>
}

function AppShell({ admin, page, username, onNavigate, onLogout, children }: { admin: boolean; page: Page; username: string; onNavigate: (page: Page) => void; onLogout: () => void; children: ReactNode }) {
  return <div className="min-h-screen md:grid md:grid-cols-[228px_minmax(0,1fr)]"><Sidebar admin={admin} page={page} onNavigate={p => onNavigate(p as Page)} onLogout={onLogout} /><div className="min-w-0"><header className="flex h-[72px] items-center justify-end gap-3 border-b border-line bg-white px-4 md:h-[98px] md:px-[52px]"><i className="grid h-11 w-11 place-items-center rounded-full bg-primary md:h-[50px] md:w-[50px]"><Icon name="person" className="h-7 w-7" /></i><div><b className="block text-base font-semibold md:text-xl">{username}</b><span className="text-xs font-medium text-primary">{admin ? 'Administrator' : 'Mahasiswa'}</span></div></header><main className="mx-auto max-w-[1212px] px-4 py-5 md:px-12 md:pb-12 md:pt-6">{children}</main></div></div>
}

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [checking, setChecking] = useState(() => !!session.get())
  const [bootError, setBootError] = useState(''); const [notice, setNotice] = useState('')
  const [page, setPage] = useState<Page>('login')
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null); const [purpose, setPurpose] = useState('')
  const [bookingDate, setBookingDate] = useState(todayInJakarta); const [startTime, setStartTime] = useState('08:00'); const [endTime, setEndTime] = useState('10:00')
  const [search, setSearch] = useState<TimeWindow | null>(null); const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('semua'); const [expanded, setExpanded] = useState<number|null>(null)
  const [query, setQuery] = useState(''); const [adminPage, setAdminPage] = useState(1); const [editingRoom, setEditingRoom] = useState<Room|null>(null)
  const [modal, setModal] = useState<{ type: 'toggle'|'cancel'|'logout'; room?: Room; booking?: Booking }|null>(null)
  const [lastBooking, setLastBooking] = useState<Booking | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [student, setStudent] = useState(emptyStudent); const [registered, setRegistered] = useState<User | null>(null)
  const [busy, setBusy] = useState(false); const [actionError, setActionError] = useState('')

  const go = (next: Page) => { setActionError(''); setPage(next); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const enter = (next: User) => { setUser(next); setNotice(''); go(next.peran === 'ADMIN' ? 'admin' : 'catalog') }
  const leave = (message = '') => {
    session.clear(); setUser(null); setNotice(message); setModal(null); setSearch(null); setSelectedRoom(null); setLastBooking(null)
    setBookingDate(todayInJakarta()); setStartTime('08:00'); setEndTime('10:00'); setHistoryFilter('semua'); setExpanded(null)
    setQuery(''); setAdminPage(1); setStudent(emptyStudent); setRegistered(null); setBusy(false); go('login')
  }
  const restore = () => {
    if (!session.get()) return
    setChecking(true); setBootError('')
    api.me().then(enter, err => { if (session.get()) setBootError(errorText(err)) }).finally(() => setChecking(false))
  }
  useEffect(() => { setUnauthorizedHandler(leave); restore() }, [])

  const admin = user?.peran === 'ADMIN'
  // Proteksi halaman berdasarkan role.
  const view: Page = admin ? (page === 'room-form' || page === 'student-form' ? page : 'admin') : (page === 'admin' || page === 'room-form' || page === 'student-form' || page === 'login' ? 'catalog' : page)

  const available = useLoad(user && view === 'catalog' && search ? () => api.availableRooms(search) : null, [user?.user_id, view, search])
  const history = useLoad(user && view === 'history' ? () => api.bookings(historyFilter) : null, [user?.user_id, view, historyFilter])
  const allRooms = useLoad(admin && (view === 'admin' || view === 'room-form') ? api.allRooms : null, [user?.user_id, admin, view === 'admin'])

  const rooms = allRooms.data ?? []
  const needle = query.trim().toLowerCase()
  const adminMatches = rooms.filter(r => `${r.kode_ruang} ${r.nama_ruang} ${r.gedung}`.toLowerCase().includes(needle))
  const pageCount = Math.max(1, Math.ceil(adminMatches.length / 6))
  const currentPage = Math.min(adminPage, pageCount)
  const visibleAdminRooms = adminMatches.slice((currentPage-1)*6, currentPage*6)
  const buildings = [...new Set(rooms.map(r => r.gedung))]
  const floors = [...new Set(['Lantai 1', 'Lantai 2', 'Lantai 3', form.floor])]
  const facilityOptions = [...new Set(['Proyektor', 'Stopkontak', 'AC', ...(editingRoom?.fasilitas ?? [])])]

  // Menjalankan aksi tulis: mencegah klik ganda dan menampilkan pesan error.
  const run = async (action: () => Promise<void>) => {
    setBusy(true); setActionError('')
    try { await action() } catch (err) { setActionError(errorText(err)) } finally { setBusy(false) }
  }
  const openBooking = (room: Room) => { setSelectedRoom(room); setPurpose(''); go('book') }
  const confirmBooking = () => run(async () => {
    if (!selectedRoom || !search) { go('catalog'); return }
    try {
      setLastBooking(await api.createBooking({ ruang_id: selectedRoom.ruang_id, ...search, keperluan: purpose.trim() || 'Kegiatan Belajar' }))
      go('done')
    } catch (err) {
      // Bentrok atau ruangan tidak tersedia: tampilkan halaman gagal. Lainnya tetap di form.
      if (!(err instanceof ApiError) || (err.status !== 404 && err.status !== 409)) throw err
      go('failed'); setActionError(err.message)
    }
  })
  const openModal = (next: NonNullable<typeof modal>) => { setActionError(''); setModal(next) }
  const closeModal = () => { setActionError(''); setModal(null) }
  const confirmCancel = (booking: Booking) => run(async () => {
    try { await api.cancelBooking(booking.booking_id) }
    catch (err) { if (err instanceof ApiError && err.status === 409) history.reload(); throw err }
    setExpanded(null); setModal(null); history.reload()
  })
  const confirmToggle = (room: Room) => run(async () => {
    await api.updateRoom(room.ruang_id, { status_aktif: !room.status_aktif })
    setModal(null); allRooms.reload()
  })
  const startRoomForm = (room?: Room) => {
    setEditingRoom(room ?? null)
    setForm(room ? { kode: room.kode_ruang, name: room.nama_ruang, building: room.gedung, floor: room.lantai, capacity: String(room.kapasitas), facilities: [...room.fasilitas], active: room.status_aktif } : emptyForm)
    go('room-form')
  }
  const formReady = !!(form.kode.trim() && form.name.trim() && form.building.trim() && form.facilities.length)
  const saveRoom = (e: FormEvent) => {
    e.preventDefault(); if (!formReady || busy) return
    const input = { kode_ruang: form.kode.trim(), nama_ruang: form.name.trim(), gedung: form.building.trim(), lantai: form.floor, kapasitas: Number(form.capacity), fasilitas: form.facilities, status_aktif: form.active }
    run(async () => {
      if (editingRoom) await api.updateRoom(editingRoom.ruang_id, input)
      else await api.createRoom(input)
      setAdminPage(1); setQuery(''); go('admin')
    })
  }
  const studentReady = /^\d{11}$/.test(student.nim) && !!student.nama.trim() && student.password.length >= 6 && student.password === student.confirm
  const saveStudent = (e: FormEvent) => {
    e.preventDefault(); if (!studentReady || busy) return
    setRegistered(null)
    run(async () => {
      setRegistered(await api.registerStudent({ nim: student.nim, nama: student.nama.trim(), password: student.password }))
      setStudent(emptyStudent)
    })
  }
  const toggleFacility = (facility: string) => setForm(current => ({ ...current, facilities: current.facilities.includes(facility) ? current.facilities.filter(f => f !== facility) : [...current.facilities, facility] }))

  if (checking) return <main className="grid min-h-screen place-items-center p-4"><Notice>Memuat sesi…</Notice></main>
  if (bootError && !user) return <main className="grid min-h-screen place-items-center p-4"><Notice onRetry={restore}>{bootError}</Notice></main>
  if (!user) return <AuthPage notice={notice} onLogin={enter} />
  const logout = async () => {
    setBusy(true)
    await api.logout().catch(() => {}) // sesi lokal tetap dihapus
    leave()
  }
  const header = (title: string, subtitle?: string) => <><h2 className="text-2xl font-semibold text-navy md:text-[28px]">{title}</h2>{subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}</>
  const backButton = (label: string, target: Page) => <button onClick={() => go(target)} className="mb-7 flex items-center gap-1 text-base font-semibold text-ink hover:text-primary"><Icon name="back" className="rotate-90" />{label}</button>

  return <AppShell admin={admin} page={view} username={user.nama} onNavigate={p => { setRegistered(null); go(p) }} onLogout={() => openModal({ type: 'logout' })}>
    {view === 'catalog' && <>
      <div className="mb-5"><h2 className="text-2xl font-semibold text-navy md:text-[28px]">Dashboard Mahasiswa</h2><p className="mt-1 text-sm text-muted">Cari ruangan kelas dan lakukan pemesanan sesuai kebutuhanmu.</p></div>
      <section className="rounded-[24px] bg-gradient-to-b from-[#153885] to-primary p-5 text-white md:p-8"><h2 className="text-2xl font-semibold">Cari Ruangan</h2><p className="mb-6 mt-1 max-w-xs text-sm">Pilih tanggal dan jam untuk melihat ruang kelas yang masih tersedia.</p>
        <div className="grid gap-3 rounded-xl bg-white p-5 text-navy md:grid-cols-2 xl:grid-cols-[1.2fr_.85fr_.85fr_1fr] md:p-6">
          <label className="grid gap-2 text-sm font-semibold md:text-base">Tanggal<input type="date" min={todayInJakarta()} value={bookingDate} onChange={e => setBookingDate(e.target.value)} className="h-[52px] min-w-0 rounded-[10px] border border-primary px-2 text-sm font-medium" /></label>
          <label className="grid gap-2 text-sm font-semibold md:text-base">Jam mulai<input type="time" value={startTime} onChange={e => setStartTime(e.target.value)} className="h-[52px] rounded-[10px] border border-primary px-2 text-sm font-medium" /></label>
          <label className="grid gap-2 text-sm font-semibold md:text-base">Jam selesai<input type="time" value={endTime} onChange={e => setEndTime(e.target.value)} className="h-[52px] rounded-[10px] border border-primary px-2 text-sm font-medium" /></label>
          <Button disabled={!bookingDate || endTime <= startTime} className="self-end text-base" onClick={() => setSearch({ tanggal: bookingDate, jam_mulai: startTime, jam_selesai: endTime })}>Cari ruang</Button>
        </div>
      </section>
      {search && <><div className="mt-7 flex flex-wrap items-center justify-between gap-2"><h3 className="text-lg font-semibold">Ruang tersedia</h3><span className="text-sm text-muted">{toDisplayDate(search.tanggal)} · {search.jam_mulai}–{search.jam_selesai}</span></div>
        {available.loading && <Notice>Memuat ruangan…</Notice>}
        {available.error && <Notice onRetry={available.reload}>{available.error}</Notice>}
        <div className="mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{available.data?.map(room => <RoomCard key={room.ruang_id} room={room} onBook={openBooking} />)}</div>
        {available.data?.length === 0 && <Notice>Tidak ada ruangan yang tersedia.</Notice>}</>}
    </>}

    {view === 'book' && selectedRoom && search && <>{backButton('Pemesanan ruangan','catalog')}{header('Pemesanan Ruangan','Lengkapi detail pemesanan ruang kelas')}
      <div className="mt-6 grid gap-6 rounded-[20px] bg-white p-5 shadow-[0_6px_40px_#94a3b833] md:grid-cols-[1.4fr_1fr] md:gap-8 md:p-8">
        <div className="flex flex-col justify-center gap-4 rounded-[16px] border border-line p-5"><p className="flex items-center gap-2 text-sm font-medium"><Icon name="building" className="h-6 w-6 rounded bg-tint p-1" />Ringkasan ruangan</p><div className="flex items-center justify-between gap-2"><h3 className="text-xl font-semibold">{selectedRoom.kode_ruang}</h3><span className="rounded-lg bg-success px-4 py-2 text-xs font-semibold text-white">Tersedia</span></div><RoomLocation building={selectedRoom.gedung} floor={selectedRoom.lantai} capacity={selectedRoom.kapasitas} /><p className="text-sm font-semibold text-[#526581]">Fasilitas</p><FacilityChips facilities={selectedRoom.fasilitas} /></div>
        <div className="grid content-start gap-4"><div className="grid gap-3 rounded-[16px] border border-line p-5"><p className="flex items-center gap-2 text-sm font-medium"><Icon name="clockb" className="h-5 w-5" />Ringkasan waktu</p><KeyValue label="Tanggal" value={toDisplayDate(search.tanggal)} /><KeyValue label="Jam" value={`${search.jam_mulai} - ${search.jam_selesai}`} /></div><label className="grid gap-3 rounded-[16px] border border-line p-5 text-sm font-medium"><span className="flex items-center gap-2"><Icon name="pencil" className="h-5 w-5" />Keperluan pemesanan</span><textarea maxLength={255} value={purpose} onChange={e => setPurpose(e.target.value)} placeholder="Masukkan keperluan pemesanan...." className="min-h-[87px] resize-y rounded-[10px] border border-line p-2 font-normal" /></label></div>
        <div className="md:col-span-2"><ErrorText>{actionError}</ErrorText></div>
        <Button disabled={busy} className="md:col-span-2 md:ml-auto md:w-[257px]" onClick={confirmBooking}>Konfirmasi Pesanan</Button>
      </div>
    </>}

    {view === 'done' && lastBooking && <div className="grid justify-items-center gap-7 rounded-2xl bg-white p-5 text-center md:p-12"><Icon name="check" className="h-[85px] w-[85px]" /><h2 className="-mt-4 text-xl font-semibold text-ink">Pemesanan berhasil</h2><div className="w-full overflow-hidden rounded-[20px] border border-line text-left shadow-[0_6px_40px_#2563eb33]"><div className="bg-primary px-5 py-7 text-center font-medium text-white">Kode pemesanan<b className="mt-2 block text-2xl">{lastBooking.kode_booking}</b></div><div className="grid gap-4 p-6 text-sm md:p-8"><div className="flex items-center justify-between"><h3 className="text-lg font-semibold">{lastBooking.kode_ruang}</h3><span className="rounded-lg bg-success px-3 py-1 text-xs font-semibold text-white">Aktif</span></div><KeyValue label="Lokasi" value={`${lastBooking.gedung}, ${lastBooking.lantai}`} /><KeyValue label="Tanggal" value={toDisplayDate(lastBooking.tanggal)} /><KeyValue label="Jam" value={`${lastBooking.jam_mulai} - ${lastBooking.jam_selesai}`} /><KeyValue label="Pemesan" value={user.nama} /><KeyValue label="Keperluan" value={lastBooking.keperluan} /></div></div><div className="flex w-full flex-wrap justify-center gap-4"><Button className="w-full max-w-[345px]" onClick={() => go('history')}>Lihat Pesanan</Button><Button variant="line" className="w-full max-w-[345px]" onClick={() => go('catalog')}>Kembali ke katalog</Button></div></div>}

    {view === 'failed' && <div className="grid justify-items-center gap-6 rounded-2xl bg-white p-6 text-center shadow-[0_6px_40px_#94a3b833] md:p-12"><div className="grid h-24 w-24 place-items-center rounded-full bg-red-50"><Icon name="danger" className="h-16 w-16" /></div><h2 className="text-xl font-semibold text-ink">Pemesanan Gagal</h2><p className="max-w-lg text-sm leading-relaxed text-muted">Maaf, pesanan belum dapat diproses. Silakan periksa kembali jadwal dan ketersediaan ruangan, lalu coba lakukan pemesanan ulang.</p><ErrorText>{actionError}</ErrorText><div className="flex w-full max-w-[345px] flex-col gap-3"><Button onClick={() => go('catalog')}>Kembali ke Katalog</Button><Button variant="line" onClick={() => go('catalog')}>Coba Lagi</Button></div></div>}

    {view === 'history' && <>{backButton('Riwayat','catalog')}<div className="flex flex-wrap gap-2">{historyFilters.map(([value, label]) => <button key={value} onClick={() => { setHistoryFilter(value); setExpanded(null) }} className={`h-10 rounded-[10px] border px-6 text-sm font-medium ${historyFilter === value ? 'border-primary bg-primary font-semibold text-white' : 'border-line bg-white hover:bg-tint'}`}>{label}</button>)}</div>
      {history.loading && <Notice>Memuat riwayat…</Notice>}
      {history.error && <Notice onRetry={history.reload}>{history.error}</Notice>}
      <div className="mt-6 grid items-start gap-6 sm:grid-cols-2 xl:grid-cols-3">{history.data?.map(booking => { const cancelled = booking.status_tampil === 'DIBATALKAN'; const open = expanded === booking.booking_id; return <article key={booking.booking_id} className={`grid gap-3 rounded-[20px] bg-white p-5 text-sm shadow-[0_6px_40px_#94a3b833] ${cancelled ? 'text-muted' : ''}`}><div className="flex items-center justify-between gap-2"><h3 className={`text-lg font-semibold ${cancelled ? 'line-through' : ''}`}>{booking.kode_ruang}</h3><span className={`rounded-lg px-3 py-1 text-xs font-semibold text-white ${statusStyle[booking.status_tampil]}`}>{statusLabel[booking.status_tampil]}</span></div><div className="flex flex-wrap items-center gap-3 text-xs font-medium text-muted"><span className="flex items-center gap-1"><Icon name="date" />{toDisplayDate(booking.tanggal)}</span><span className="flex items-center gap-1"><Icon name="clockb" />{booking.jam_mulai} - {booking.jam_selesai}</span></div><button onClick={() => setExpanded(open ? null : booking.booking_id)} aria-expanded={open} aria-label="Detail pemesanan" className="ml-auto p-1"><Icon name="chevron" className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} /></button>
        {open && <><KeyValue label="Kode pemesanan" value={booking.kode_booking} /><KeyValue label="Lokasi" value={`${booking.gedung}, ${booking.lantai}`} /><KeyValue label="Keperluan" value={booking.keperluan} /></>}{canCancel(booking) && <Button variant="danger" className="mt-2 w-full" onClick={() => openModal({ type: 'cancel', booking })}>Batalkan</Button>}
      </article> })}</div>{history.data?.length === 0 && <Notice>Belum ada riwayat pemesanan.</Notice>}
    </>}

    {view === 'admin' && <>{header('Kelola Ruangan','Atur data ruang kelas')}
      <div className="my-6 grid gap-4 md:grid-cols-3">{[{label:'Total Ruangan',value:rooms.length,icon:'stotal',bg:'bg-primary'},{label:'Ruangan Aktif',value:rooms.filter(r=>r.status_aktif).length,icon:'sok',bg:'bg-success'},{label:'Ruangan Nonaktif',value:rooms.filter(r=>!r.status_aktif).length,icon:'sno',bg:'bg-danger'}].map(s=><div key={s.label} className="flex h-[90px] items-center gap-5 rounded-[14px] bg-white px-4 shadow-[0_6px_40px_#94a3b833]"><i className={`grid h-14 w-14 shrink-0 place-items-center rounded-[14px] ${s.bg}`}><Icon name={s.icon} className="h-9 w-9" /></i><div className="text-sm font-medium text-muted">{s.label}<br/><b className="text-[28px] font-semibold text-navy">{allRooms.data ? s.value : '–'}</b> <span className="text-base text-navy">Ruangan</span></div></div>)}</div>
      <div className="grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(220px,1fr)]"><label className="flex h-12 items-center gap-2 rounded-[14px] border border-[#d9dde0] bg-white px-4"><Icon name="search" /><input value={query} onChange={e => { setQuery(e.target.value); setAdminPage(1) }} placeholder="Cari nama ruang" aria-label="Cari nama ruang" className="min-w-0 flex-1 border-0 bg-transparent text-sm outline-none" /></label><Button onClick={() => startRoomForm()} className="gap-2"><Icon name="plus" className="shrink-0" />Tambah Ruangan</Button></div>
      {allRooms.loading && <Notice>Memuat ruangan…</Notice>}
      {allRooms.error && <Notice onRetry={allRooms.reload}>{allRooms.error}</Notice>}
      <div className="mt-4 grid items-start gap-5 sm:grid-cols-2 xl:grid-cols-3">{visibleAdminRooms.map(room => <RoomCard key={room.ruang_id} room={room} admin onEdit={startRoomForm} onToggle={r => openModal({ type: 'toggle', room: r })} />)}</div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4"><span className="text-sm text-muted">{adminMatches.length ? `Menampilkan ${(currentPage-1)*6+1} – ${Math.min(currentPage*6,adminMatches.length)} dari ${adminMatches.length} ruangan` : allRooms.data ? 'Ruangan tidak ditemukan' : ''}</span><div className="flex items-center gap-1.5"><button aria-label="Halaman sebelumnya" disabled={currentPage===1} onClick={() => setAdminPage(currentPage-1)} className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-white"><Icon name="prev" /></button>{Array.from({length:pageCount},(_,i)=><button key={i} onClick={() => setAdminPage(i+1)} className={`h-9 min-w-9 rounded-lg border px-2 text-sm ${currentPage===i+1?'border-primary bg-primary text-white':'border-line bg-white text-muted'}`}>{i+1}</button>)}<button aria-label="Halaman berikutnya" disabled={currentPage>=pageCount} onClick={() => setAdminPage(currentPage+1)} className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-white"><Icon name="next" /></button></div></div>
    </>}

    {view === 'student-form' && <>{header('Tambah Mahasiswa','Daftarkan akun mahasiswa baru')}
      <form onSubmit={saveStudent} className="mt-6 grid gap-6 rounded-[20px] bg-white p-5 shadow-[0_6px_40px_#94a3b833] md:grid-cols-2 md:gap-x-10 md:p-8"><h3 className="flex items-center gap-3 text-xl font-semibold md:col-span-2"><Icon name="form" className="h-9 w-9" />Data mahasiswa</h3>
        <div className="grid content-start gap-5"><label className="grid gap-2 text-sm font-semibold">NIM <span className="text-danger">*</span><input required inputMode="numeric" pattern="\d{11}" maxLength={11} title="NIM terdiri dari 11 digit angka" value={student.nim} onChange={e=>setStudent({...student,nim:e.target.value})} placeholder="Masukkan NIM 11 digit" className="h-12 rounded-[10px] border border-line px-3 text-sm font-normal" /></label><label className="grid gap-2 text-sm font-semibold">Nama lengkap <span className="text-danger">*</span><input required maxLength={100} value={student.nama} onChange={e=>setStudent({...student,nama:e.target.value})} placeholder="Masukkan nama lengkap" className="h-12 rounded-[10px] border border-line px-3 text-sm font-normal" /></label></div>
        <div className="grid content-start gap-5"><label className="grid gap-2 text-sm font-semibold">Password <span className="text-danger">*</span><input required type="password" minLength={6} maxLength={72} autoComplete="new-password" value={student.password} onChange={e=>setStudent({...student,password:e.target.value})} placeholder="Masukkan password" className="h-12 rounded-[10px] border border-line px-3 text-sm font-normal" /></label><label className="grid gap-2 text-sm font-semibold">Konfirmasi Password <span className="text-danger">*</span><input required type="password" minLength={6} maxLength={72} autoComplete="new-password" value={student.confirm} onChange={e=>setStudent({...student,confirm:e.target.value})} placeholder="Ulangi password" className="h-12 rounded-[10px] border border-line px-3 text-sm font-normal" /></label></div>
        {student.confirm && student.password !== student.confirm && <p role="alert" className="text-sm text-danger md:col-span-2">Konfirmasi password tidak sama.</p>}
        {registered && <p role="status" className="rounded-[10px] bg-green-50 p-3 text-sm text-success md:col-span-2">Akun {registered.nama} ({registered.username}) berhasil dibuat.</p>}
        <div className="md:col-span-2"><ErrorText>{actionError}</ErrorText></div>
        <div className="flex flex-wrap justify-end gap-3 md:col-span-2"><Button type="button" variant="line" className="w-full md:w-[168px]" onClick={()=>go('admin')}>Batal</Button><Button type="submit" disabled={busy || !studentReady} className="w-full md:w-[168px]">Daftar</Button></div>
      </form>
    </>}
    {view === 'room-form' && <>{backButton(`${editingRoom ? 'Edit' : 'Tambah'} ruangan`,'admin')}{header(`${editingRoom ? 'Edit' : 'Tambah'} Ruangan`,editingRoom ? 'Perbarui informasi ruangan' : 'Lengkapi informasi ruangan baru')}
      <form onSubmit={saveRoom} className="mt-6 grid gap-6 rounded-[20px] bg-white p-5 shadow-[0_6px_40px_#94a3b833] md:grid-cols-2 md:gap-x-10 md:p-8"><h3 className="flex items-center gap-3 text-xl font-semibold md:col-span-2"><Icon name="form" className="h-9 w-9" />Data ruangan</h3>
        <div className="grid content-start gap-5"><label className="grid gap-2 text-sm font-semibold">Kode ruang <span className="text-danger">*</span><input required maxLength={20} pattern="[A-Za-z0-9][A-Za-z0-9._\/\-]*" title="Huruf, angka, titik, garis miring, atau tanda hubung, tanpa spasi" value={form.kode} onChange={e=>setForm({...form,kode:e.target.value})} placeholder="Contoh: A10.02.12" className="h-12 rounded-[10px] border border-line px-3 text-sm font-normal" /></label><label className="grid gap-2 text-sm font-semibold">Nama ruang <span className="text-danger">*</span><input required maxLength={100} value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Contoh: Ruang Kuliah 101" className="h-12 rounded-[10px] border border-line px-3 text-sm font-normal" /></label><div className="grid grid-cols-2 gap-4"><label className="grid gap-2 text-sm font-semibold">Lokasi <span className="text-danger">*</span><input required maxLength={100} list="daftar-gedung" value={form.building} onChange={e=>setForm({...form,building:e.target.value})} placeholder="Contoh: GKB" className="h-12 min-w-0 rounded-[10px] border border-line px-3 text-sm font-normal" /><datalist id="daftar-gedung">{buildings.map(b=><option key={b} value={b} />)}</datalist></label><label className="grid gap-2 text-sm font-semibold">Lantai <span className="text-danger">*</span><select value={form.floor} onChange={e=>setForm({...form,floor:e.target.value})} className="h-12 rounded-[10px] border border-line bg-white px-2 text-sm font-normal">{floors.map(f=><option key={f} value={f}>{f}</option>)}</select></label></div><label className="grid gap-2 text-sm font-semibold">Kapasitas <span className="text-danger">*</span><input required type="number" min="1" value={form.capacity} onChange={e=>setForm({...form,capacity:e.target.value})} placeholder="Contoh: 40" className="h-12 rounded-[10px] border border-line px-3 text-sm font-normal" /></label></div>
        <div className="grid content-start gap-6"><fieldset className="grid gap-3"><legend className="mb-3 text-sm font-semibold">Fasilitas <span className="text-danger">*</span></legend><div className="flex flex-wrap gap-2">{facilityOptions.map(f=><label key={f} className="flex h-10 cursor-pointer items-center gap-2 rounded-[10px] border border-[#d9e1f0] px-2 text-sm font-medium"><input type="checkbox" checked={form.facilities.includes(f)} onChange={()=>toggleFacility(f)} className="accent-primary" />{f}</label>)}</div></fieldset>
          <label className="flex items-center justify-between text-sm font-semibold">Status ruangan<input type="checkbox" checked={form.active} onChange={e=>setForm({...form,active:e.target.checked})} className="h-5 w-10 accent-primary" /></label><p className="flex gap-2 rounded-[10px] bg-[#f3f6fb] p-3 text-xs leading-relaxed"><Icon name="info" />Aktifkan ruangan agar dapat ditampilkan di katalog dan dapat dipesan oleh mahasiswa.</p></div>
        <div className="md:col-span-2"><ErrorText>{actionError}</ErrorText></div>
        <div className="flex flex-wrap justify-end gap-3 md:col-span-2"><Button type="button" variant="line" className="w-full md:w-[168px]" onClick={()=>go('admin')}>Batal</Button><Button type="submit" disabled={busy || !formReady} className="w-full md:w-[168px]">Simpan</Button></div>
      </form>
    </>}

    {modal?.type === 'logout' && <Modal title="Yakin Ingin Keluar?" description="Anda akan keluar dari akun dan kembali ke halaman login." confirmText="Keluar" danger busy={busy} onClose={closeModal} onConfirm={logout} />}
    {modal?.type === 'toggle' && modal.room && <Modal title={`${modal.room.status_aktif ? 'Nonaktifkan' : 'Aktifkan'} ruangan?`} description={modal.room.status_aktif ? 'Ruangan tidak akan ditampilkan di katalog dan tidak dapat dipesan oleh mahasiswa.' : 'Ruangan akan ditampilkan kembali di katalog dan dapat dipesan oleh mahasiswa.'} confirmText={modal.room.status_aktif ? 'Nonaktifkan' : 'Aktifkan'} danger={modal.room.status_aktif} busy={busy} error={actionError} onClose={closeModal} onConfirm={()=>confirmToggle(modal.room!)} />}
    {modal?.type === 'cancel' && modal.booking && <Modal title="Batalkan pemesanan?" description="Slot waktu akan dibuka kembali dan bisa dipesan oleh pengguna lain." confirmText="Batalkan" danger busy={busy} error={actionError} onClose={closeModal} onConfirm={()=>confirmCancel(modal.booking!)}><KeyValue label="Ruangan" value={modal.booking.kode_ruang} /><KeyValue label="Tanggal" value={toDisplayDate(modal.booking.tanggal)} /><KeyValue label="Jam" value={`${modal.booking.jam_mulai} - ${modal.booking.jam_selesai}`} /></Modal>}
  </AppShell>
}
