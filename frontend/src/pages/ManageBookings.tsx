import { useEffect, useState } from 'react'
import { BookingFilters, CancelBookingDialog, initialQuery, invalidRange, StatusBadge } from '../components/BookingControls'
import { Icon } from '../components/Icons'
import { Button, Confirm, KeyValue, Notice, PageTitle, Pagination, SuccessText } from '../components/UI'
import { useLoad } from '../hooks/useLoad'
import { useMobile } from '../hooks/useMobile'
import { api, ApiError } from '../services/api'
import { canCancel, displayDate } from '../time'
import type { HistoryQuery, StudentBooking } from '../types'

const perPage = 6
type BookingAction = { kind: 'cancel' | 'delete'; booking: StudentBooking }

function BookingCard({ booking, onAction }: { booking: StudentBooking; onAction: (action: BookingAction) => void }) {
  const { pemesan, status_tampil: status } = booking
  return <article className="mobile-card flex min-w-0 flex-col gap-4 rounded-[20px] border border-line/70 bg-white p-5 text-sm shadow-sm">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0 wrap-anywhere">
        <h3 className="text-lg leading-6 font-bold">{booking.kode_ruang}</h3>
        <p className="mt-1 text-xs text-muted">{booking.nama_ruang}</p>
      </div>
      <StatusBadge status={status} />
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-tint p-2.5 text-xs font-medium">
      <span className="flex items-center gap-1"><Icon name="date" />{displayDate(booking.tanggal)}</span>
      <span className="flex items-center gap-1"><Icon name="clockb" />{booking.jam_mulai} – {booking.jam_selesai} WIB</span>
    </div>
    <div className="flex items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-tint font-semibold text-primary">{pemesan.nama[0].toUpperCase()}</span>
      <div className="min-w-0 wrap-anywhere">
        <h4 className="font-semibold">{pemesan.nama}</h4>
        <p className="text-xs text-muted">{/^\d{11}$/.test(pemesan.username) ? 'NIM' : 'Username'}: {pemesan.username}</p>
      </div>
    </div>
    <div className="grid grid-cols-1 gap-3 border-t border-line/70 pt-4">
      <KeyValue label="Kode" value={booking.kode_booking} />
      <KeyValue label="Lokasi" value={`${booking.gedung}, ${booking.lantai}`} />
      <KeyValue label="Keperluan" value={booking.keperluan} />
    </div>
    {status === 'AKTIF' ? (
      canCancel(booking)
        ? <Button variant="danger" className="mt-auto" onClick={() => onAction({ kind: 'cancel', booking })}>Batalkan pemesanan</Button>
        : <p className="mt-auto text-center text-sm text-muted">Sedang berlangsung</p>
    ) : <button type="button" className="danger-action mt-auto min-h-[41px] border border-danger md:min-h-12"
      onClick={() => onAction({ kind: 'delete', booking })}>
      <Icon name="trash" />Hapus pemesanan
    </button>}
  </article>
}

interface Props {
  newCount: number
  onRead: (id: number) => void
}

export default function ManageBookings({ newCount, onRead }: Props) {
  const mobile = useMobile()
  const [datesOpen, setDatesOpen] = useState(false)
  const [query, setQuery] = useState(initialQuery)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [action, setAction] = useState<BookingAction | null>(null)
  const [message, setMessage] = useState('')
  const bookings = useLoad(invalidRange(query) ? null : () => api.studentBookings(query), [query])
  const needle = search.trim().toLowerCase()
  const results = (bookings.data ?? []).filter(b =>
    [b.pemesan.nama, b.pemesan.username, b.kode_booking, b.kode_ruang, b.nama_ruang, b.gedung]
      .some(value => value.toLowerCase().includes(needle)))
  const current = Math.min(page, Math.max(1, Math.ceil(results.length / perPage)))
  const visible = results.slice((current - 1) * perPage, current * perPage)

  useEffect(() => {
    if (bookings.data?.length && current === 1 && !needle && query.status === 'semua' && !query.dari && !query.sampai) {
      onRead(bookings.data[0].booking_id)
    }
  }, [bookings.data, current, needle, query, onRead])

  function filter(next: HistoryQuery) {
    setQuery(next)
    setPage(1)
    setMessage('')
    if (next === initialQuery) setSearch('')
  }

  async function confirm({ kind, booking }: BookingAction) {
    try {
      if (kind === 'delete') await api.deleteStudentBooking(booking.booking_id)
      else await api.cancelStudentBooking(booking.booking_id)
    } catch (err) {
      if (err instanceof ApiError && [404, 409].includes(err.status)) bookings.reload()
      throw err
    }
    setMessage(`Pemesanan ${booking.kode_booking} atas nama ${booking.pemesan.nama} berhasil ${kind === 'delete' ? 'dihapus' : 'dibatalkan'}.`)
    bookings.reload()
    window.scrollTo(0, 0)
  }

  return <div className="grid min-w-0 grid-cols-1 gap-5">
    <div className="flex items-center justify-between gap-2">
      <PageTitle title={mobile ? 'Kelola pemesanan' : 'Kelola Pemesanan'}
        subtitle={mobile ? 'Pantau pesanan mahasiswa' : 'Pantau jadwal, batalkan pesanan sebelum jam mulai, atau hapus riwayat pemesanan.'} />
      <button type="button" aria-label="Muat ulang pemesanan" disabled={bookings.loading || invalidRange(query)}
        onClick={() => { setMessage(''); bookings.reload() }} className="text-action min-h-11 min-w-11 shrink-0">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 4v6h-6M20 10a8 8 0 1 0-.6 6" />
        </svg>
        <span className="max-md:hidden">Muat ulang</span>
      </button>
    </div>
    {newCount > 0 && !bookings.loading && <button className="rounded-xl bg-tint p-3 text-sm font-semibold text-primary"
      onClick={() => { filter(initialQuery); bookings.reload() }}>Lihat {newCount} pemesanan baru</button>}
    <section className="panel history-filters grid grid-cols-1 gap-4">
      <div className="flex min-h-12 min-w-0 items-center gap-2 rounded-[10px] border border-line bg-white px-4 focus-within:border-primary">
        <Icon name="search" />
        <input type="search" aria-label="Cari pemesanan" placeholder={mobile ? 'Cari nama, NIM, ruang…' : 'Cari nama, NIM, kode pemesanan, atau ruangan'}
          className="min-h-11 min-w-0 flex-1 text-sm outline-none" value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); setMessage('') }} />
        {mobile && <button aria-label="Filter tanggal" aria-expanded={datesOpen} onClick={() => setDatesOpen(!datesOpen)}
          className={`-mr-3 grid size-11 place-items-center rounded-lg ${datesOpen || query.dari || query.sampai ? 'bg-tint' : ''}`}>
          <Icon name="date" className="size-[18px]" />
        </button>}
      </div>
      <BookingFilters query={query} showDates={!mobile || datesOpen} onChange={filter} />
    </section>
    <SuccessText>{message}</SuccessText>
    {bookings.loading && <Notice>Memuat pemesanan…</Notice>}
    {bookings.error && <Notice onRetry={bookings.reload}>{bookings.error}</Notice>}
    {bookings.data && (results.length === 0 ? <Notice>Tidak ada pemesanan yang sesuai.</Notice> : <>
      <h3 className="font-semibold">Daftar pemesanan <span className="ml-1 rounded-lg bg-tint px-2 py-1 text-sm text-primary">{results.length}</span></h3>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {visible.map(booking => <BookingCard key={booking.booking_id} booking={booking}
          onAction={next => { setMessage(''); setAction(next) }} />)}
      </div>
      <Pagination count={results.length} perPage={perPage} page={current} onChange={value => { setPage(value); window.scrollTo(0, 0) }} />
    </>)}
    {action?.kind === 'cancel' && <CancelBookingDialog booking={action.booking} onClose={() => setAction(null)} onConfirm={() => confirm(action)} />}
    {action?.kind === 'delete' && <Confirm title="Hapus pemesanan?" confirmText="Hapus permanen"
      onClose={() => setAction(null)} onConfirm={() => confirm(action)}>
      <p>Pemesanan <b>{action.booking.kode_booking}</b> atas nama <b>{action.booking.pemesan.nama}</b> akan dihapus permanen dari daftar admin dan riwayat mahasiswa.</p>
    </Confirm>}
  </div>
}
