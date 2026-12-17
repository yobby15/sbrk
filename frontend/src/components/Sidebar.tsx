import { Icon } from './Icons'
import type { Page } from '../types'

interface Props { admin: boolean; page: Page; onNavigate: (page: Page) => void; onLogout: () => void }
export default function Sidebar({ admin, page, onNavigate, onLogout }: Props) {
  const nav = (target: Page, icon: string, label: string) => (
    <button key={target} aria-current={page === target ? 'page' : undefined} onClick={() => onNavigate(target)}
      className={`flex items-center justify-center gap-1 rounded-lg px-1 py-3 text-xs font-semibold transition-colors sm:gap-2 sm:px-2 sm:text-sm md:justify-start ${page === target ? 'bg-primary text-white' : 'text-navy hover:bg-tint'}`}>
      <Icon name={icon} className="hidden size-[18px] min-[360px]:block" />{label}
    </button>
  )
  return <aside className="border-b border-line bg-white px-4 py-3 md:border-r md:border-b-0 md:py-10">
    <nav className="grid grid-cols-2 gap-2 md:sticky md:top-10 md:flex md:h-[calc(100vh-70px)] md:flex-col md:gap-3">
      <div className="h-10 shrink-0 overflow-hidden md:mb-5 md:h-12"><img src="/assets/logo.png" alt="SBRK" className="h-full w-full object-contain object-left" /></div>
      <small className="hidden text-sm font-medium text-muted md:block">Menu</small>
      {admin ? <>
        {nav('admin', page === 'admin' ? 'bnav' : 'bnav_off', 'Kelola Ruangan')}
        {nav('students', page === 'students' ? 'person' : 'person_off', 'Kelola Mahasiswa')}
      </> : <>
        {nav('catalog', page === 'catalog' ? 'grid_on' : 'grid', 'Katalog ruang')}
        {nav('history', page === 'history' ? 'history_on' : 'history', 'Riwayat')}
      </>}
      <button onClick={onLogout} className="col-start-2 row-start-1 flex items-center justify-self-end gap-2 rounded-lg bg-danger px-3 py-2 text-sm font-semibold text-white transition hover:bg-red-700 md:mt-auto md:py-3"><Icon name="logout" />Keluar</button>
    </nav>
  </aside>
}
