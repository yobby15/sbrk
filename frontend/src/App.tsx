import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Icon } from './components/Icons'
import Sidebar from './components/Sidebar'
import { Button, Confirm, ErrorText, Notice } from './components/UI'
import { useAction } from './hooks/useAction'
import { useBookingNotifications } from './hooks/useBookingNotifications'
import { useLoad } from './hooks/useLoad'
import { useMobile } from './hooks/useMobile'
import BookRoom from './pages/BookRoom'
import Catalog from './pages/Catalog'
import History from './pages/History'
import ManageBookings from './pages/ManageBookings'
import ManageRooms from './pages/ManageRooms'
import ManageStudents from './pages/ManageStudents'
import { api, errorText, session, setUnauthorizedHandler } from './services/api'
import type { Page, Room, RoomSearch, User } from './types'

function AuthPage({ notice, onLogin }: { notice: string; onLogin: (user: User) => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const health = useLoad(api.health, [])
  const mobile = useMobile()
  const { run, busy, error } = useAction()

  function submit(event: FormEvent) {
    event.preventDefault()
    run(async () => {
      const result = await api.login(username.trim(), password)
      session.set(result.token)
      onLogin(result.pengguna)
    })
  }

  return <div className="login grid min-h-screen bg-white md:grid-cols-[1.18fr_1fr]">
    <div className="login-art overflow-hidden md:h-screen">
      <img src="/assets/hero.png" alt="Ilustrasi SBRK" className="h-full w-full object-cover" />
    </div>
    <form onSubmit={submit} className="mx-auto grid w-full content-center gap-3.5 md:w-[min(478px,calc(100%-48px))] md:gap-5">
      <div className="max-md:mb-1.5">
        <h1 className="text-2xl leading-tight font-bold md:text-4xl">Selamat Datang!</h1>
        <p className="mt-2 max-w-[420px] text-sm leading-tight text-muted md:text-xl md:leading-relaxed">Masuk untuk melakukan pemesanan ruang kelas</p>
      </div>
      {health.error && <Notice onRetry={health.reload}>{health.error}</Notice>}
      <label className="field max-md:font-medium md:text-lg">
        <span>Username<span className="max-md:sr-only"> atau NIM</span></span>
        <input required minLength={3} maxLength={50} value={username} onChange={e => setUsername(e.target.value)}
          placeholder={mobile ? 'Masukkan username' : 'Masukkan username atau NIM'} autoComplete="username" className="control px-4 md:h-14 md:rounded-[14px] md:px-5 md:text-base" />
      </label>
      <label className="field max-md:font-medium md:text-lg">
        Password
        <input required minLength={6} maxLength={72} type="password" value={password} onChange={e => setPassword(e.target.value)}
          placeholder="Masukkan password" autoComplete="current-password" className="control px-4 md:h-14 md:rounded-[14px] md:px-5 md:text-base" />
      </label>
      <ErrorText>{error || notice}</ErrorText>
      <Button type="submit" disabled={busy || !username.trim() || !password} className="mt-1.5 md:mt-1 md:min-h-[58px] md:rounded-[14px] md:text-lg">
        {busy ? 'Memproses…' : 'Masuk'}
      </Button>
      <p className="hidden text-center text-sm text-muted md:block">Belum punya akun? Hubungi admin.</p>
    </form>
  </div>
}

function Dashboard({ user, onLogout }: { user: User; onLogout: () => void }) {
  const admin = user.peran === 'ADMIN'
  const notifications = useBookingNotifications(admin ? user.user_id : null)
  const [page, setPage] = useState<Page>(admin ? 'admin' : 'catalog')
  const [loggingOut, setLoggingOut] = useState(false)
  const [search, setSearch] = useState<RoomSearch | null>(null)
  const [room, setRoom] = useState<Room | null>(null)
  const catalog = page === 'catalog' && !room

  function navigate(next: Page) {
    setRoom(null)
    setPage(next)
    window.scrollTo(0, 0)
  }

  function content() {
    if (admin && page === 'bookings') return <ManageBookings newCount={notifications.count} onRead={notifications.markSeen} />
    if (admin) return page === 'students' ? <ManageStudents /> : <ManageRooms />
    if (page === 'history') return <History onBack={() => navigate('catalog')} />
    if (room && search) return <BookRoom room={room} time={search.time} name={user.nama}
      onBack={() => navigate('catalog')} onHistory={() => navigate('history')} />
    return <Catalog search={search} onSearch={setSearch} onBook={selected => { setRoom(selected); window.scrollTo(0, 0) }} />
  }

  return <div className={`dashboard min-h-screen md:grid md:grid-cols-[228px_minmax(0,1fr)] ${admin ? 'admin-screen' : catalog ? 'catalog-screen' : ''}`}>
    <Sidebar user={user} page={page} newBookings={notifications.count} onNavigate={navigate} onLogout={() => setLoggingOut(true)} />
    <div className="min-w-0">
      <header className="hidden items-center justify-end gap-3 border-b border-line bg-white py-3 md:flex md:min-h-[98px] md:px-[52px]">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary md:size-[50px]"><Icon name="person" className="size-7" /></span>
        <div className="min-w-0 wrap-anywhere">
          <b className="block text-base font-semibold md:text-xl">{user.nama}</b>
          <span className="text-xs font-medium text-primary">{admin ? 'Administrator' : 'Mahasiswa'}</span>
        </div>
      </header>
      <main className="mx-auto max-w-[1212px] px-[15px] pt-5 pb-10 md:px-6 md:pb-12 md:pt-6 lg:px-12">{content()}</main>
    </div>
    {loggingOut && <Confirm title="Yakin ingin keluar?" icon="exit" confirmText="Keluar" onClose={() => setLoggingOut(false)}
      onConfirm={async () => {
        await api.logout().catch(() => {}) // Sesi lokal tetap dihapus saat server tidak terjangkau.
        onLogout()
      }}>
      Anda akan keluar dari akun dan kembali ke halaman login.
    </Confirm>}
  </div>
}

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [checking, setChecking] = useState(() => !!session.get())
  const [bootError, setBootError] = useState('')
  const [notice, setNotice] = useState('')

  function leave(message = '') {
    session.clear()
    setUser(null)
    setNotice(message)
    setChecking(false)
    setBootError('')
  }

  useEffect(() => {
    setUnauthorizedHandler(leave)
    return () => setUnauthorizedHandler(() => {})
  }, [])

  useEffect(() => {
    if (!checking) return
    let current = true
    api.me().then(
      profile => { if (current) setUser(profile) },
      err => { if (current && session.get()) setBootError(errorText(err)) },
    ).finally(() => { if (current) setChecking(false) })
    return () => { current = false }
  }, [checking])

  if (checking || bootError) return <main className="grid min-h-screen place-items-center p-4">
    {checking ? <Notice>Memuat sesi…</Notice> : <Notice onRetry={() => { setBootError(''); setChecking(true) }}>{bootError}</Notice>}
  </main>
  if (!user) return <AuthPage notice={notice} onLogin={setUser} />
  return <Dashboard user={user} onLogout={leave} />
}
