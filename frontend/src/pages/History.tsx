import { useState } from 'react'
import { BookingFilters, CancelBookingDialog, initialQuery, invalidRange, StatusBadge } from '../components/BookingControls'
import BookingDetails from '../components/BookingDetails'
import { Icon } from '../components/Icons'
import { BackTitle, Button, Notice, PageTitle } from '../components/UI'
import { useLoad } from '../hooks/useLoad'
import { useMobile } from '../hooks/useMobile'
import { api, ApiError } from '../services/api'
import { canCancel, displayDate } from '../time'
import type { Booking, HistoryQuery } from '../types'

export default function History({ onBack }: { onBack: () => void }) {
  const mobile = useMobile()
  const [datesOpen, setDatesOpen] = useState(false)
  const [query, setQuery] = useState(initialQuery)
  const [expanded, setExpanded] = useState<number | null>(null)
  const [cancelling, setCancelling] = useState<Booking | null>(null)
  const history = useLoad(invalidRange(query) ? null : () => api.bookings(query), [query])
  const detail = useLoad(expanded ? () => api.booking(expanded) : null, [expanded])

  function filter(next: HistoryQuery) {
    setExpanded(null)
    setQuery(next)
  }

  async function cancel(booking: Booking) {
    try {
      await api.cancelBooking(booking.booking_id)
    } catch (err) {
      if (!(err instanceof ApiError) || err.status !== 409) throw err
      setExpanded(null)
      history.reload()
      throw err
    }
    setExpanded(null)
    history.reload()
  }

  return <div className="grid min-w-0 grid-cols-1 gap-5">
    {mobile ? <div className="flex items-center justify-between">
      <BackTitle title="Riwayat pemesanan" onBack={onBack} />
      <button type="button" aria-label="Filter tanggal" aria-expanded={datesOpen} onClick={() => setDatesOpen(!datesOpen)}
        className={`-my-2.5 grid size-11 place-items-center rounded-xl ${datesOpen || query.dari || query.sampai ? 'bg-tint' : ''}`}>
        <Icon name="date" className="size-[18px]" />
      </button>
    </div> : <PageTitle title="Riwayat Pemesanan" subtitle="Lihat detail dan status pemesanan ruang kelasmu." />}
    <section className="panel history-filters grid gap-4 max-md:mt-0.5">
      <BookingFilters query={query} showDates={!mobile || datesOpen} onChange={filter} />
    </section>
    {history.loading && <Notice>Memuat riwayat…</Notice>}
    {history.error && <Notice onRetry={history.reload}>{history.error}</Notice>}
    {history.data?.length === 0 && <Notice>Tidak ada pemesanan yang sesuai.</Notice>}
    <div className="grid min-w-0 grid-cols-1 items-start gap-3 md:grid-cols-2 md:gap-5 xl:grid-cols-3">
      {history.data?.map(item => {
        const open = expanded === item.booking_id
        const fresh = open && detail.data?.booking_id === item.booking_id ? detail.data : null
        const booking = fresh ?? item
        const status = booking.status_tampil
        const dateAndTime = <span className="flex flex-wrap gap-3 text-xs font-medium text-muted">
          <span className="flex items-center gap-1"><Icon name="date" />{displayDate(booking.tanggal)}</span>
          <span className="flex items-center gap-1"><Icon name="clockb" />{booking.jam_mulai} – {booking.jam_selesai}{!mobile && ' WIB'}</span>
        </span>
        return <article key={item.booking_id} className="history-card mobile-card grid min-w-0 grid-cols-1 gap-4 rounded-[20px] bg-white p-5 text-sm shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className={`text-lg font-bold wrap-anywhere md:font-semibold ${status === 'DIBATALKAN' ? 'text-muted line-through' : ''}`}>{booking.kode_ruang}</h3>
            <StatusBadge status={status} />
          </div>
          {!mobile && dateAndTime}
          <button onClick={() => setExpanded(open ? null : item.booking_id)} aria-expanded={open} className="text-action history-toggle">
            {mobile && dateAndTime}
            <span className="max-md:sr-only">Detail pemesanan</span>
            <Icon name="chevron" className={`size-4 transition-transform ${mobile ? (open ? 'rotate-180' : '') : (open ? '-rotate-90' : 'rotate-90')}`} />
          </button>
          {open && detail.loading && <Notice>Memuat detail…</Notice>}
          {open && detail.error && <Notice onRetry={detail.reload}>{detail.error}</Notice>}
          {fresh && <BookingDetails booking={fresh} />}
          {canCancel(booking) && (!mobile || fresh) && <Button variant="danger" onClick={() => setCancelling(booking)}>
            {mobile ? 'Batalkan pemesanan' : 'Batalkan'}
          </Button>}
        </article>
      })}
    </div>
    {cancelling && <CancelBookingDialog booking={cancelling} onClose={() => setCancelling(null)} onConfirm={() => cancel(cancelling)} />}
  </div>
}
