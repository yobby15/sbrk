import { useState } from 'react'
import type { FormEvent } from 'react'
import BookingDetails from '../components/BookingDetails'
import { Icon } from '../components/Icons'
import { RoomSummary } from '../components/RoomCard'
import { Button, ErrorText, KeyValue, PageTitle } from '../components/UI'
import { useAction } from '../hooks/useAction'
import { ApiError, api } from '../services/api'
import { displayDate, timeError } from '../time'
import type { Booking, Room, TimeWindow } from '../types'

interface Props {
  room: Room
  time: TimeWindow
  name: string
  onBack: () => void
  onHistory: () => void
}

export default function BookRoom({ room, time, name, onBack, onHistory }: Props) {
  const [purpose, setPurpose] = useState('')
  const [booking, setBooking] = useState<Booking | null>(null)
  const [failure, setFailure] = useState('')
  const { run, busy, error } = useAction()
  const length = purpose.trim().length

  function confirm(event: FormEvent) {
    event.preventDefault()
    if (length < 5 || length > 255) return
    const invalidTime = timeError(time)
    if (invalidTime) { setFailure(invalidTime); return }
    run(async () => {
      try {
        const result = await api.createBooking({ ruang_id: room.ruang_id, ...time, keperluan: purpose.trim() })
        setBooking(result)
      } catch (err) {
        if (!(err instanceof ApiError) || ![404, 409].includes(err.status)) throw err
        setFailure(err.message)
      }
      window.scrollTo(0, 0)
    })
  }

  if (failure) return <div className="panel grid justify-items-center gap-5 text-center">
    <Icon name="danger" className="size-16" />
    <h2 className="text-xl font-semibold">Pemesanan Gagal</h2>
    <ErrorText>{failure}</ErrorText>
    <Button onClick={onBack}>Kembali ke katalog</Button>
    <Button variant="line" onClick={onHistory}>Lihat Pesanan</Button>
  </div>

  if (booking) return <div className="panel grid justify-items-center gap-6 text-center">
    <Icon name="check" className="size-20" />
    <h2 className="text-xl font-semibold">Pemesanan berhasil</h2>
    <div className="w-full max-w-2xl overflow-hidden rounded-[20px] border border-line">
      <div className="bg-primary p-6 font-medium text-white">
        Kode pemesanan<b className="mt-2 block text-xl wrap-anywhere">{booking.kode_booking}</b>
      </div>
      <div className="grid gap-4 p-5 text-left md:p-8">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-lg font-semibold wrap-anywhere">{booking.kode_ruang}</h3>
          <span className="rounded-lg bg-green-50 px-3 py-1 text-xs font-semibold text-green-800">Aktif</span>
        </div>
        <BookingDetails booking={booking} name={name} />
      </div>
    </div>
    <div className="flex w-full max-w-2xl flex-wrap gap-4">
      <Button className="flex-1" onClick={onHistory}>Lihat Pesanan</Button>
      <Button className="flex-1" variant="line" onClick={onBack}>Kembali ke katalog</Button>
    </div>
  </div>

  return <div className="grid gap-5">
    <button className="text-action justify-self-start" onClick={onBack} disabled={busy}><Icon name="back" className="rotate-90" />Kembali ke katalog</button>
    <PageTitle title="Pemesanan Ruangan" subtitle="Lengkapi detail pemesanan ruang kelas." />
    <form className="panel grid gap-5 lg:grid-cols-2" onSubmit={confirm}>
      <div className="grid min-w-0 content-start gap-4 rounded-2xl border border-line p-5">
        <h3 className="flex items-center gap-2 text-sm font-medium"><Icon name="building" />Ringkasan ruangan</h3>
        <RoomSummary room={room} available />
      </div>
      <div className="grid min-w-0 content-start gap-4">
        <div className="grid gap-3 rounded-2xl border border-line p-5">
          <h3 className="flex items-center gap-2 text-sm font-medium"><Icon name="clockb" />Ringkasan waktu</h3>
          <KeyValue label="Tanggal" value={displayDate(time.tanggal)} />
          <KeyValue label="Jam" value={`${time.jam_mulai} – ${time.jam_selesai} WIB`} />
        </div>
        <label className="field">
          Keperluan pemesanan
          <textarea required minLength={5} maxLength={255} value={purpose} onChange={e => setPurpose(e.target.value)}
            placeholder="Masukkan keperluan pemesanan" className="control min-h-24 resize-y" />
          <span className={`text-xs font-normal ${purpose && length < 5 ? 'text-danger' : 'text-muted'}`}>Minimal 5 karakter · {length}/255</span>
        </label>
        <ErrorText>{error}</ErrorText>
        <Button type="submit" disabled={busy || length < 5 || length > 255}>{busy ? 'Memproses…' : 'Konfirmasi Pesanan'}</Button>
      </div>
    </form>
  </div>
}
