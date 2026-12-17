import { useState } from 'react'
import type { ReactNode } from 'react'
import { useLoad } from '../hooks/useLoad'
import { api } from '../services/api'
import { todayInJakarta } from '../time'
import type { Room } from '../types'
import { Icon } from './Icons'
import { Button, Dialog, Notice } from './UI'

const facilityIcons: Record<string, string> = { AC: 'ac', Stopkontak: 'plug', Proyektor: 'projector' }

export function RoomSummary({ room, available }: { room: Room; available?: boolean }) {
  return <>
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0 wrap-anywhere">
        <h3 className="text-lg font-semibold">{room.kode_ruang}</h3>
        <p className="text-xs text-muted">{room.nama_ruang}</p>
      </div>
      <span className={`rounded-lg px-3 py-1 text-xs font-semibold ${room.status_aktif ? 'bg-green-50 text-green-800' : 'bg-red-50 text-danger'}`}>
        {room.status_aktif ? (available ? 'Tersedia' : 'Aktif') : 'Nonaktif'}
      </span>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-tint px-2 py-2.5 text-xs font-medium text-ink">
      <span className="flex min-w-0 items-center gap-1 wrap-anywhere"><Icon name="pin" />{room.gedung}, {room.lantai}</span>
      <span className="flex items-center gap-1"><Icon name="users" />{room.kapasitas} orang</span>
    </div>
    <div>
      <p className="mb-2 text-sm font-semibold text-[#526581]">Fasilitas</p>
      <div className="flex flex-wrap gap-1.5">
        {room.fasilitas.map(f => <span key={f} className="flex items-center gap-1.5 rounded-lg border border-[#d9e1f0] px-2 py-1.5 text-xs font-medium wrap-anywhere">
          {facilityIcons[f] && <Icon name={facilityIcons[f]} />}{f}
        </span>)}
        {!room.fasilitas.length && <span className="text-xs text-muted">Belum ada fasilitas tercatat.</span>}
      </div>
    </div>
  </>
}

function RoomDetails({ id, date, onClose }: { id: number; date?: string; onClose: () => void }) {
  const [day, setDay] = useState(date || todayInJakarta)
  const room = useLoad(() => api.room(id), [id])
  const schedule = useLoad(day ? () => api.schedule(id, day) : null, [id, day])
  const slots = schedule.data?.tanggal === day ? schedule.data.slot_terisi : undefined

  return <Dialog title="Detail & jadwal ruangan" onClose={onClose}>
    {room.loading && <Notice>Memuat ruangan…</Notice>}
    {room.error && <Notice onRetry={room.reload}>{room.error}</Notice>}
    {room.data && <>
      <RoomSummary room={room.data} />
      <label className="field border-t border-line pt-4">
        Tanggal jadwal
        <input type="date" value={day} onChange={e => setDay(e.target.value)} className="control" />
      </label>
      <div className="grid gap-2">
        <h3 className="text-sm font-semibold">Jadwal terisi (WIB)</h3>
        {!day && <p className="text-sm text-muted">Pilih tanggal untuk melihat jadwal.</p>}
        {schedule.loading && <Notice>Memuat jadwal…</Notice>}
        {schedule.error && <Notice onRetry={schedule.reload}>{schedule.error}</Notice>}
        {slots?.length === 0 && <p className="text-sm text-muted">Tidak ada pemesanan aktif pada tanggal ini.</p>}
        {slots?.map(slot => <p key={slot.jam_mulai} className="flex items-center gap-2 rounded-lg bg-tint p-3 text-sm font-medium">
          <Icon name="clockb" />{slot.jam_mulai} – {slot.jam_selesai}
        </p>)}
      </div>
    </>}
    <Button variant="line" onClick={onClose}>Tutup</Button>
  </Dialog>
}

interface Props {
  room: Room
  date?: string
  onBook?: (room: Room) => void
  children?: ReactNode
}

export default function RoomCard({ room, date, onBook, children }: Props) {
  const [open, setOpen] = useState(false)
  return <article className="flex min-w-0 flex-col gap-4 rounded-[20px] border border-line/70 bg-white p-[18px] shadow-[0_6px_40px_#94a3b833]">
    <RoomSummary room={room} available={!!onBook} />
    <button className="text-action mt-auto border-t border-line/60 pt-3" onClick={() => setOpen(true)}>
      <Icon name="date" />Detail & jadwal
    </button>
    {onBook && <Button disabled={!room.status_aktif} onClick={() => onBook(room)}>Pesan ruang ini</Button>}
    {children}
    {open && <RoomDetails id={room.ruang_id} date={date} onClose={() => setOpen(false)} />}
  </article>
}
