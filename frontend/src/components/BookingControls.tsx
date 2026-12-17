import { useMobile } from '../hooks/useMobile'
import { displayDate } from '../time'
import type { Booking, BookingStatus, HistoryFilter, HistoryQuery, StudentBooking } from '../types'
import { Button, Confirm, ErrorText, KeyValue } from './UI'

export const initialQuery: HistoryQuery = { status: 'semua', dari: '', sampai: '' }
export const invalidRange = ({ dari, sampai }: HistoryQuery) => !!(dari && sampai && sampai < dari)

const filters: [HistoryFilter, string][] = [['semua', 'Semua'], ['aktif', 'Aktif'], ['selesai', 'Selesai'], ['dibatalkan', 'Dibatalkan']]
const statusLabel: Record<BookingStatus, string> = { AKTIF: 'Aktif', SELESAI: 'Selesai', DIBATALKAN: 'Dibatalkan' }
const statusStyle: Record<BookingStatus, string> = {
  AKTIF: 'bg-green-50 text-green-800',
  SELESAI: 'bg-slate-100 text-slate-700',
  DIBATALKAN: 'bg-red-50 text-danger',
}

export function StatusBadge({ status }: { status: BookingStatus }) {
  return <span data-status={status} className={`rounded-lg px-3 py-1 text-xs font-semibold ${statusStyle[status]}`}>{statusLabel[status]}</span>
}

interface FilterProps {
  query: HistoryQuery
  showDates: boolean
  onChange: (next: HistoryQuery) => void
}

export function BookingFilters({ query, showDates, onChange }: FilterProps) {
  return <>
    <div className="flex flex-wrap gap-1.5 md:gap-2">
      {filters.map(([value, label]) => <button key={value} aria-pressed={query.status === value}
        onClick={() => onChange({ ...query, status: value })}
        className={`rounded-[10px] border px-2 py-2 text-xs font-medium min-[370px]:px-3 md:px-4 md:py-2.5 md:text-sm ${query.status === value ? 'border-primary bg-primary text-white' : 'border-line hover:bg-tint'}`}>
        {label}
      </button>)}
    </div>
    {showDates && <div className="grid grid-cols-1 items-end gap-3 lg:grid-cols-[1fr_1fr_auto]">
      <label className="field">
        Dari tanggal
        <input type="date" className="control" value={query.dari} max={query.sampai || undefined} onChange={e => onChange({ ...query, dari: e.target.value })} />
      </label>
      <label className="field">
        Sampai tanggal
        <input type="date" className="control" value={query.sampai} min={query.dari || undefined} onChange={e => onChange({ ...query, sampai: e.target.value })} />
      </label>
      <Button variant="line" onClick={() => onChange(initialQuery)}>Reset filter</Button>
    </div>}
    {invalidRange(query) && <ErrorText>Tanggal akhir tidak boleh lebih awal dari tanggal mulai.</ErrorText>}
  </>
}

interface CancelProps {
  booking: Booking | StudentBooking
  onClose: () => void
  onConfirm: () => Promise<void>
}

export function CancelBookingDialog({ booking, onClose, onConfirm }: CancelProps) {
  const mobile = useMobile()
  const student = 'pemesan' in booking ? booking.pemesan : null
  return <Confirm layout="sheet" title="Batalkan pemesanan?" confirmText={mobile || student ? 'Ya, batalkan' : 'Batalkan'}
    cancelText={mobile ? 'Tidak, simpan pesanan' : student ? 'Kembali' : 'Batal'} onClose={onClose} onConfirm={onConfirm}>
    <p>Slot waktu akan dibuka kembali dan bisa dipesan oleh pengguna lain.</p>
    {student && <>
      <KeyValue label="Pemesan" value={`${student.nama} (${student.username})`} />
      <KeyValue label="Kode" value={booking.kode_booking} />
    </>}
    <KeyValue label="Ruangan" value={booking.kode_ruang} />
    <KeyValue label="Tanggal" value={displayDate(booking.tanggal)} />
    <KeyValue label="Jam" value={`${booking.jam_mulai} – ${booking.jam_selesai}${mobile ? '' : ' WIB'}`} />
  </Confirm>
}
