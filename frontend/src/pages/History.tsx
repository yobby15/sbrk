import { useState } from 'react'
import BookingDetails from '../components/BookingDetails'
import { Icon } from '../components/Icons'
import { Button, Confirm, ErrorText, KeyValue, Notice, PageTitle } from '../components/UI'
import { useLoad } from '../hooks/useLoad'
import { api, ApiError } from '../services/api'
import { canCancel, displayDate } from '../time'
import type { Booking, BookingStatus, HistoryFilter, HistoryQuery } from '../types'

const filters: [HistoryFilter, string][] = [['semua', 'Semua'], ['aktif', 'Aktif'], ['selesai', 'Selesai'], ['dibatalkan', 'Dibatalkan']]
const statusLabel: Record<BookingStatus, string> = { AKTIF: 'Aktif', SELESAI: 'Selesai', DIBATALKAN: 'Dibatalkan' }
const statusStyle: Record<BookingStatus, string> = {
  AKTIF: 'bg-green-50 text-green-800',
  SELESAI: 'bg-slate-100 text-slate-700',
  DIBATALKAN: 'bg-red-50 text-danger',
}
const initial: HistoryQuery = { status: 'semua', dari: '', sampai: '' }

export default function History() {
  const [query, setQuery] = useState(initial)
  const [expanded, setExpanded] = useState<number | null>(null)
  const [cancelling, setCancelling] = useState<Booking | null>(null)
  const invalid = query.dari && query.sampai && query.sampai < query.dari
  const history = useLoad(invalid ? null : () => api.bookings(query), [query])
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

  return <div className="grid min-w-0 gap-5">
    <PageTitle title="Riwayat Pemesanan" subtitle="Lihat detail dan status pemesanan ruang kelasmu." />
    <section className="panel grid gap-4">
      <div className="flex flex-wrap gap-2">
        {filters.map(([value, label]) => <button key={value} aria-pressed={query.status === value}
          onClick={() => filter({ ...query, status: value })}
          className={`rounded-[10px] border px-4 py-2.5 text-sm font-medium ${query.status === value ? 'border-primary bg-primary text-white' : 'border-line hover:bg-tint'}`}>
          {label}
        </button>)}
      </div>
      <div className="grid items-end gap-3 lg:grid-cols-[1fr_1fr_auto]">
        <label className="field">
          Dari tanggal
          <input type="date" className="control" value={query.dari} max={query.sampai || undefined} onChange={e => filter({ ...query, dari: e.target.value })} />
        </label>
        <label className="field">
          Sampai tanggal
          <input type="date" className="control" value={query.sampai} min={query.dari || undefined} onChange={e => filter({ ...query, sampai: e.target.value })} />
        </label>
        <Button variant="line" onClick={() => filter(initial)}>Reset filter</Button>
      </div>
      {invalid && <ErrorText>Tanggal akhir tidak boleh lebih awal dari tanggal mulai.</ErrorText>}
    </section>
    {history.loading && <Notice>Memuat riwayat…</Notice>}
    {history.error && <Notice onRetry={history.reload}>{history.error}</Notice>}
    {history.data?.length === 0 && <Notice>Tidak ada pemesanan yang sesuai.</Notice>}
    <div className="grid min-w-0 items-start gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {history.data?.map(item => {
        const open = expanded === item.booking_id
        const fresh = open && detail.data?.booking_id === item.booking_id ? detail.data : null
        const booking = fresh ?? item
        const status = booking.status_tampil
        return <article key={item.booking_id} className="grid min-w-0 gap-4 rounded-[20px] bg-white p-5 text-sm shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className={`text-lg font-semibold wrap-anywhere ${status === 'DIBATALKAN' ? 'text-muted line-through' : ''}`}>{booking.kode_ruang}</h3>
            <span className={`rounded-lg px-3 py-1 text-xs font-semibold ${statusStyle[status]}`}>{statusLabel[status]}</span>
          </div>
          <div className="flex flex-wrap gap-3 text-xs font-medium text-muted">
            <span className="flex items-center gap-1"><Icon name="date" />{displayDate(booking.tanggal)}</span>
            <span className="flex items-center gap-1"><Icon name="clockb" />{booking.jam_mulai} – {booking.jam_selesai} WIB</span>
          </div>
          <button onClick={() => setExpanded(open ? null : item.booking_id)} aria-expanded={open} className="text-action">
            Detail pemesanan<Icon name="chevron" className={`size-4 transition-transform ${open ? '-rotate-90' : 'rotate-90'}`} />
          </button>
          {open && detail.loading && <Notice>Memuat detail…</Notice>}
          {open && detail.error && <Notice onRetry={detail.reload}>{detail.error}</Notice>}
          {fresh && <BookingDetails booking={fresh} />}
          {canCancel(booking) && <Button variant="danger" onClick={() => setCancelling(booking)}>Batalkan</Button>}
        </article>
      })}
    </div>
    {cancelling && <Confirm title="Batalkan pemesanan?" confirmText="Batalkan" onClose={() => setCancelling(null)} onConfirm={() => cancel(cancelling)}>
      <p>Slot waktu akan dibuka kembali dan bisa dipesan oleh pengguna lain.</p>
      <KeyValue label="Ruangan" value={cancelling.kode_ruang} />
      <KeyValue label="Tanggal" value={displayDate(cancelling.tanggal)} />
      <KeyValue label="Jam" value={`${cancelling.jam_mulai} – ${cancelling.jam_selesai} WIB`} />
    </Confirm>}
  </div>
}
