import type { Room, RoomFilters } from '../types'

export const emptyFilters: RoomFilters = { q: '', kapasitas_min: '', fasilitas: [] }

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
