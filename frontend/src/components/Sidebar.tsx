import { Icon } from './Icons'

interface Props { admin: boolean; page: string; onNavigate: (page: string) => void; onLogout: () => void }
export default function Sidebar({ admin, page, onNavigate, onLogout }: Props) {
  const nav = (target: string, icon: string, label: string, active: boolean) => (
    <button key={target} onClick={() => onNavigate(target)} className={`flex items-center gap-2 rounded-lg px-2 py-3 text-left text-sm font-semibold transition-colors ${active ? 'bg-primary text-white' : 'text-navy hover:bg-tint'}`}>
      <Icon name={icon} className="h-[18px] w-[18px]" />{label}
    </button>
  )
  return <aside className="border-r border-line bg-white px-4 py-6 md:px-4 md:py-10">
    <nav className="flex h-full flex-row flex-wrap items-center gap-3 md:sticky md:top-10 md:h-[calc(100vh-70px)] md:flex-col md:items-stretch">
      <div className="mb-1 h-10 w-[150px] shrink-0 overflow-hidden md:mb-5 md:h-12 md:w-full"><img src="/assets/logo.png" alt="SBRK" className="h-full w-full object-contain object-left" /></div>
      <small className="hidden text-sm font-medium text-muted md:block">Menu</small>
      {admin ? <>
        {nav('admin', page === 'student-form' ? 'bnav_off' : 'bnav', 'Kelola Ruangan', page !== 'student-form')}
        {nav('student-form', page === 'student-form' ? 'person' : 'person_off', 'Tambah Mahasiswa', page === 'student-form')}
      </> : <>
        {nav('catalog', page === 'catalog' || page === 'book' || page === 'done' ? 'grid_on' : 'grid', 'Katalog ruang', page !== 'history')}
        {nav('history', page === 'history' ? 'history_on' : 'history', 'Riwayat', page === 'history')}
      </>}
      <button onClick={onLogout} className="ml-auto flex items-center gap-2 rounded-lg bg-danger px-3 py-3 text-sm font-semibold text-white transition hover:bg-red-700 md:mt-auto md:ml-0"><Icon name="logout" />Keluar</button>
    </nav>
  </aside>
}
