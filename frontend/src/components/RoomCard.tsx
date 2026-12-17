import { Icon } from './Icons'

import type { Room } from '../types'

interface Props { room: Room; admin?: boolean; onBook?: (room: Room) => void; onEdit?: (room: Room) => void; onToggle?: (room: Room) => void }
const facilityIcons: Record<string, string> = { AC: 'ac', Stopkontak: 'plug', Proyektor: 'projector' }
export function FacilityChips({ facilities }: { facilities: string[] }) {
  return <div className="flex flex-wrap gap-1.5">{facilities.map(f => <span key={f} className="flex items-center gap-1.5 rounded-lg border border-[#d9e1f0] px-2 py-1.5 text-xs font-medium"><Icon name={facilityIcons[f]} />{f}</span>)}</div>
}
export function RoomLocation({ building, floor, capacity }: { building: string; floor: string; capacity: number }) {
  return <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-tint px-2 py-2.5 text-xs font-medium text-ink"><span className="flex items-center gap-1"><Icon name="pin" />{building}, {floor}</span><span className="flex items-center gap-1"><Icon name="users" />{capacity} Orang</span></div>
}
export default function RoomCard({ room, admin = false, onBook, onEdit, onToggle }: Props) {
  return <article className="flex flex-col gap-4 rounded-[20px] border border-line/70 bg-white p-[18px] shadow-[0_6px_40px_#94a3b833]">
    <div className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><h3 className="break-words text-lg font-semibold">{room.kode_ruang}</h3><p className="text-xs text-muted">{room.nama_ruang}</p></div><span className={`rounded-[10px] px-3.5 py-1 text-xs font-semibold text-white ${room.status_aktif ? 'bg-success' : 'bg-danger'}`}>{admin ? (room.status_aktif ? 'Aktif' : 'Nonaktif') : (room.status_aktif ? 'Tersedia' : 'Tidak tersedia')}</span></div>
    <RoomLocation building={room.gedung} floor={room.lantai} capacity={room.kapasitas} />
    <p className="text-sm font-semibold text-[#526581]">Fasilitas</p><FacilityChips facilities={room.fasilitas} />
    {admin ? <div className="grid grid-cols-2 gap-2 border-t border-[#d9e1f0] pt-4"><button onClick={() => onEdit?.(room)} className="flex items-center justify-center gap-1 rounded-lg border border-primary px-2 py-2.5 text-sm font-semibold text-primary hover:bg-tint"><Icon name="pen" />Edit</button><button onClick={() => onToggle?.(room)} className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-2.5 text-sm font-semibold ${room.status_aktif ? 'border-danger text-danger hover:bg-red-50' : 'border-success text-success hover:bg-green-50'}`}><Icon name={room.status_aktif ? 'trash' : 'power'} />{room.status_aktif ? 'Nonaktifkan' : 'Aktifkan'}</button></div>
      : <button disabled={!room.status_aktif} onClick={() => onBook?.(room)} className="flex min-h-[48px] items-center justify-center rounded-[10px] border border-primary bg-primary px-4 py-3 text-sm font-bold text-white hover:bg-blue-700">Pesan ruang ini</button>}
  </article>
}
