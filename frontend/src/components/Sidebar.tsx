import { useRef } from 'react'
import { useMobile } from '../hooks/useMobile'
import { Icon } from './Icons'
import type { Page, User } from '../types'

interface Props { user: User; page: Page; newBookings: number; onNavigate: (page: Page) => void; onLogout: () => void }
export default function Sidebar({ user, page, newBookings, onNavigate, onLogout }: Props) {
  const admin = user.peran === 'ADMIN'
  const mobile = useMobile()
  const drawer = useRef<HTMLDialogElement>(null)
  function navigate(target: Page) {
    drawer.current?.close()
    onNavigate(target)
  }

  const badge = newBookings > 0 && <span role="status" className="absolute -top-1 -right-1 min-w-5 rounded-full bg-danger px-1 text-center text-[10px] leading-5 font-semibold text-white ring-2 ring-white">
    {newBookings > 99 ? '99+' : newBookings}<span className="sr-only"> pemesanan baru</span>
  </span>
  const nav = (target: Page, icon: string, label: string) => (
    <button key={target} aria-current={page === target ? 'page' : undefined} onClick={() => navigate(target)}
      className={`relative flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm leading-[17px] font-medium transition-colors md:px-2 md:py-3 md:leading-5 md:font-semibold ${page === target ? 'bg-primary text-white' : 'text-navy hover:bg-tint'}`}>
      <Icon name={icon} className="size-3.5 md:size-[18px]" />{label}
      {target === 'bookings' && badge}
    </button>
  )
  const links = (
    <nav className="flex flex-col gap-2 px-3 pt-[18px] md:sticky md:top-10 md:h-[calc(100vh-70px)] md:gap-3 md:p-0">
      {!mobile && <div className="mb-5 h-12 shrink-0 overflow-hidden"><img src="/assets/logo.png" alt="SBRK" className="h-full w-full object-contain object-left" /></div>}
      <small className="text-[10px] leading-3 font-semibold text-muted uppercase md:text-sm md:font-medium md:normal-case">Menu</small>
      {admin ? <>
        {nav('admin', page === 'admin' ? 'bnav' : 'bnav_off', mobile ? 'Kelola ruang' : 'Kelola Ruangan')}
        {nav('bookings', page === 'bookings' ? 'history_on' : 'history', mobile ? 'Kelola pemesanan' : 'Kelola Pemesanan')}
        {nav('students', page === 'students' ? 'person' : 'person_off', mobile ? 'Kelola mahasiswa' : 'Kelola Mahasiswa')}
      </> : <>
        {nav('catalog', page === 'catalog' ? 'grid_on' : 'grid', 'Katalog ruang')}
        {nav('history', page === 'history' ? 'history_on' : 'history', mobile ? 'Riwayat pemesanan' : 'Riwayat')}
      </>}
      <hr className="mb-4 border-line md:hidden" />
      <button onClick={onLogout} className="flex items-center gap-2 rounded-lg bg-danger px-3 py-2 text-sm leading-[17px] font-medium text-white transition hover:bg-red-700 md:mt-auto md:py-3 md:leading-5 md:font-semibold"><Icon name="logout" className="size-3.5 md:size-4" />Keluar</button>
    </nav>
  )
  if (!mobile) return <aside className="border-r border-line bg-white px-4 py-10">{links}</aside>

  return <header className="mobile-header">
    <img src="/assets/mark.png" alt="SBRK" className="h-8 w-[38px] object-contain" />
    <button aria-label="Buka menu" aria-haspopup="dialog" className="relative grid size-11 place-items-center" onClick={() => drawer.current?.showModal()}>
      <svg width="20" height="16" viewBox="0 0 20 16" fill="none" aria-hidden="true">
        <path d="M1 1h18M1 8h18M1 15h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      {badge}
    </button>
    <dialog ref={drawer} aria-label="Menu utama" className="menu-drawer" onClick={event => {
      if (event.target === event.currentTarget) drawer.current?.close()
    }}>
      <div className="min-h-full pb-6">
        <div className="flex items-center gap-2 bg-linear-to-b from-primary to-[#0034ad] px-[18px] pt-[47px] pb-5 text-white">
          <span className="grid size-[43px] shrink-0 place-items-center rounded-full bg-white">
            <Icon name="person" className="user-icon size-5" />
          </span>
          <div className="grid min-w-0 gap-1">
            <b className="text-sm leading-tight font-semibold wrap-anywhere">{user.username}</b>
            <span className="justify-self-start rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-primary">{admin ? 'Administrator' : 'Mahasiswa'}</span>
          </div>
          <button aria-label="Tutup menu" className="-mt-3 -mr-2 ml-auto size-8 shrink-0 self-start text-lg font-light" onClick={() => drawer.current?.close()}>×</button>
        </div>
        {links}
      </div>
    </dialog>
  </header>
}
