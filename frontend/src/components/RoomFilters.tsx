import { useState } from 'react'
import type { Room, RoomFilters } from '../types'
import { Button, Dialog } from './UI'
import { Icon } from './Icons'

export const emptyFilters: RoomFilters = { q: '', kapasitas_min: '', fasilitas: [] }
export const hasFilters = (value: RoomFilters) => !!(value.q.trim() || value.kapasitas_min || value.fasilitas.length)
export const facilityIcons: Record<string, string> = { AC: 'ac', Stopkontak: 'plug', Proyektor: 'projector' }

export function facilityOptions(rooms: Room[]) {
  return [...new Set(rooms.flatMap(room => room.fasilitas))].sort()
}

interface FacilitiesProps {
  options: string[]
  value: string[]
  onChange: (facilities: string[]) => void
}

export function Facilities({ options, value, onChange }: FacilitiesProps) {
  return <fieldset className="min-w-0">
    <legend className="mb-2 text-sm font-semibold">Fasilitas</legend>
    <div className="flex flex-wrap gap-2">
      {options.map(option => {
        const selected = value.includes(option)
        return <label key={option} className={`flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium wrap-anywhere ${selected ? 'border-primary bg-tint text-primary' : 'border-line'}`}>
          <input type="checkbox" checked={selected} className="accent-primary"
            onChange={() => onChange(selected ? value.filter(item => item !== option) : [...value, option])} />
          {facilityIcons[option] && <Icon name={facilityIcons[option]} className="hidden size-3.5" />}
          {option}
        </label>
      })}
    </div>
  </fieldset>
}

interface Props {
  rooms: Room[]
  value: RoomFilters
  onChange: (filters: RoomFilters) => void
}

export default function RoomFilterFields({ rooms, value, onChange }: Props) {
  const options = [...new Set([...facilityOptions(rooms), ...value.fasilitas])]
  return <div className="grid gap-4">
    <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <label className="field">
        Cari ruangan
        <input type="search" placeholder="Kode, nama, atau gedung" className="control" maxLength={100}
          value={value.q} onChange={e => onChange({ ...value, q: e.target.value })} />
      </label>
      <label className="field">
        Kapasitas minimum
        <input type="number" min={0} step={1} placeholder="Jumlah orang" className="control"
          value={value.kapasitas_min} onChange={e => onChange({ ...value, kapasitas_min: e.target.value })} />
      </label>
    </div>
    {!!options.length && <Facilities options={options} value={value.fasilitas}
      onChange={fasilitas => onChange({ ...value, fasilitas })} />}
  </div>
}

export function MobileRoomFilters({ rooms, value, onChange, onBrowse }: Props & { onBrowse?: () => void }) {
  const [draft, setDraft] = useState<RoomFilters | null>(null)
  return <>
    <button type="button" aria-label="Filter ruangan" aria-haspopup="dialog" onClick={() => setDraft(value)}
      className="relative grid size-11 shrink-0 place-items-center rounded-full">
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <path d="M2 6h4m4 0h8M2 14h8m4 0h4" strokeLinecap="round" />
        <circle cx="8" cy="6" r="2" /><circle cx="12" cy="14" r="2" />
      </svg>
      {hasFilters(value) && <span className="absolute top-2 right-2 size-2 rounded-full bg-amber-400" />}
    </button>
    {draft && <Dialog title="Filter ruangan" onClose={() => setDraft(null)}>
      {!onBrowse && <p className="text-sm text-muted">{rooms.length} ruangan · {rooms.filter(r => r.status_aktif).length} aktif · {rooms.filter(r => !r.status_aktif).length} nonaktif</p>}
      <form className="grid gap-5" onSubmit={e => { e.preventDefault(); onChange(draft); setDraft(null) }}>
        <RoomFilterFields rooms={rooms} value={draft} onChange={setDraft} />
        <div className="flex gap-3">
          <Button variant="line" className="flex-1" onClick={() => setDraft(emptyFilters)}>Reset</Button>
          <Button type="submit" className="flex-1">Terapkan</Button>
        </div>
        {onBrowse && <button type="button" className="text-action" onClick={() => { onBrowse(); setDraft(null) }}>Lihat semua ruangan & jadwal</button>}
      </form>
    </Dialog>}
  </>
}
