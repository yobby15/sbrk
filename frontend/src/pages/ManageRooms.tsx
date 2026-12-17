import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Icon } from '../components/Icons'
import RoomCard from '../components/RoomCard'
import RoomFilterFields, { emptyFilters, Facilities, facilityOptions } from '../components/RoomFilters'
import { Button, Confirm, Dialog, ErrorText, Notice, PageTitle, Pagination, SuccessText } from '../components/UI'
import { useAction } from '../hooks/useAction'
import { useLoad } from '../hooks/useLoad'
import { api } from '../services/api'
import type { Room, RoomInput } from '../types'

const perPage = 6

interface RoomFormProps {
  room?: Room
  rooms: Room[]
  onClose: () => void
  onSaved: (message: string) => void
}

function RoomForm({ room, rooms, onClose, onSaved }: RoomFormProps) {
  const [facilities, setFacilities] = useState(room?.fasilitas ?? [])
  const { run, busy, error } = useAction()
  const options = [...new Set(['AC', 'Proyektor', 'Stopkontak', ...facilityOptions(rooms), ...facilities])]
  const buildings = [...new Set(rooms.map(r => r.gedung))]
  const floors = [...new Set(['Lantai 1', 'Lantai 2', 'Lantai 3', ...rooms.map(r => r.lantai)])]

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const input: RoomInput = {
      kode_ruang: String(fields.get('kode_ruang')).trim(),
      nama_ruang: String(fields.get('nama_ruang')).trim(),
      gedung: String(fields.get('gedung')).trim(),
      lantai: String(fields.get('lantai')).trim(),
      kapasitas: Number(fields.get('kapasitas')),
      fasilitas: facilities,
      status_aktif: fields.has('status_aktif'),
    }
    run(async () => {
      const saved = room ? await api.updateRoom(room.ruang_id, input) : await api.createRoom(input)
      onSaved(`Ruangan ${saved.kode_ruang} berhasil ${room ? 'diperbarui' : 'ditambahkan'}.`)
    })
  }

  return <Dialog title={room ? 'Edit Ruangan' : 'Tambah Ruangan'} busy={busy} onClose={onClose}>
    <form onSubmit={submit} className="grid gap-4">
      <label className="field">
        Kode ruang
        <input name="kode_ruang" required maxLength={20} pattern="[A-Za-z0-9][A-Za-z0-9._\/\-]*"
          title="Huruf, angka, titik, garis bawah, garis miring, atau tanda hubung, tanpa spasi"
          defaultValue={room?.kode_ruang} placeholder="Contoh: A10.02.12" className="control" />
      </label>
      <label className="field">
        Nama ruang
        <input name="nama_ruang" required maxLength={100} defaultValue={room?.nama_ruang} placeholder="Contoh: Ruang Kuliah 101" className="control" />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="field">
          Gedung
          <input name="gedung" list="buildings" required maxLength={100} defaultValue={room?.gedung} placeholder="Contoh: GKB" className="control" />
          <datalist id="buildings">{buildings.map(b => <option key={b} value={b} />)}</datalist>
        </label>
        <label className="field">
          Lantai
          <input name="lantai" list="floors" required maxLength={20} defaultValue={room?.lantai ?? 'Lantai 1'} className="control" />
          <datalist id="floors">{floors.map(f => <option key={f} value={f} />)}</datalist>
        </label>
      </div>
      <label className="field">
        Kapasitas
        <input name="kapasitas" type="number" required min={1} max={100000} defaultValue={room?.kapasitas ?? 40} className="control" />
      </label>
      <Facilities options={options} value={facilities} onChange={setFacilities} />
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" name="status_aktif" defaultChecked={room?.status_aktif ?? true} className="size-4 accent-primary" />
        Aktif dan dapat dipesan mahasiswa
      </label>
      <ErrorText>{error}</ErrorText>
      <div className="flex gap-3">
        <Button variant="line" className="flex-1" disabled={busy} onClick={onClose}>Batal</Button>
        <Button type="submit" className="flex-1" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan'}</Button>
      </div>
    </form>
  </Dialog>
}

type RoomDialog = { kind: 'form'; room?: Room } | { kind: 'toggle' | 'delete'; room: Room }

export default function ManageRooms() {
  const [dialog, setDialog] = useState<RoomDialog | null>(null)
  const [message, setMessage] = useState('')
  const [filters, setFilters] = useState(emptyFilters)
  const [applied, setApplied] = useState(emptyFilters)
  const [page, setPage] = useState(1)
  useEffect(() => {
    const timer = setTimeout(() => setApplied(filters), 250)
    return () => clearTimeout(timer)
  }, [filters])

  // Statistik dan pilihan fasilitas selalu berasal dari katalog lengkap.
  const catalog = useLoad(() => api.rooms(undefined, true), [])
  const filtering = !!(applied.q.trim() || applied.kapasitas_min || applied.fasilitas.length)
  const matches = useLoad(filtering ? () => api.rooms(applied, true) : null, [applied])
  const results = filtering ? matches : catalog
  const rooms = catalog.data ?? []
  const count = results.data?.length ?? 0
  const current = Math.min(page, Math.max(1, Math.ceil(count / perPage)))
  const visible = results.data?.slice((current - 1) * perPage, current * perPage)
  const active = rooms.filter(r => r.status_aktif).length
  const stats = [
    { label: 'Total Ruangan', value: rooms.length, icon: 'stotal', bg: 'bg-primary' },
    { label: 'Ruangan Aktif', value: active, icon: 'sok', bg: 'bg-success' },
    { label: 'Ruangan Nonaktif', value: rooms.length - active, icon: 'sno', bg: 'bg-danger' },
  ]

  function open(next: RoomDialog) {
    setMessage('')
    setDialog(next)
  }

  function reset() {
    setPage(1)
    setFilters(emptyFilters)
    setApplied(emptyFilters)
  }

  function refresh(text: string) {
    setMessage(text)
    catalog.reload()
    if (filtering) matches.reload()
  }

  return <div className="grid min-w-0 gap-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <PageTitle title="Kelola Ruangan" subtitle="Atur data, fasilitas, dan status ruang kelas." />
      <Button onClick={() => open({ kind: 'form' })}><Icon name="plus" />Tambah Ruangan</Button>
    </div>
    <div className="grid gap-3 sm:grid-cols-3">
      {stats.map(stat => <div key={stat.label} className="flex flex-wrap items-center gap-3 rounded-[14px] bg-white p-4">
        <span className={`grid size-12 shrink-0 place-items-center rounded-xl ${stat.bg}`}><Icon name={stat.icon} className="size-8" /></span>
        <div className="text-sm font-medium text-muted">{stat.label}
          <b className="block text-2xl font-semibold text-navy">{catalog.data ? stat.value : '–'}</b>
        </div>
      </div>)}
    </div>
    <section className="panel">
      <RoomFilterFields rooms={rooms} value={filters} onChange={value => { setFilters(value); setPage(1) }} />
      {filtering && <button className="text-action mt-2" onClick={reset}>Reset filter</button>}
    </section>
    <SuccessText>{message}</SuccessText>
    {catalog.error && <Notice onRetry={catalog.reload}>{catalog.error}</Notice>}
    {filtering && matches.error && <Notice onRetry={matches.reload}>{matches.error}</Notice>}
    {results.loading && <Notice>Memuat ruangan…</Notice>}
    {results.data && !count && <Notice>Ruangan tidak ditemukan.</Notice>}
    <div className="grid min-w-0 gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {visible?.map(room => <RoomCard key={room.ruang_id} room={room}>
        <div className="flex flex-wrap justify-between gap-1">
          <button className="text-action" onClick={() => open({ kind: 'form', room })}><Icon name="pen" />Edit</button>
          <button className="text-action" onClick={() => open({ kind: 'toggle', room })}>{room.status_aktif ? 'Nonaktifkan' : 'Aktifkan'}</button>
          <button className="danger-action" onClick={() => open({ kind: 'delete', room })}><Icon name="trash" />Hapus</button>
        </div>
      </RoomCard>)}
    </div>
    <Pagination count={count} perPage={perPage} page={current} onChange={setPage} />
    {dialog?.kind === 'form' && <RoomForm room={dialog.room} rooms={rooms} onClose={() => setDialog(null)}
      onSaved={text => { setDialog(null); reset(); refresh(text) }} />}
    {dialog?.kind === 'toggle' && <Confirm
      title={`${dialog.room.status_aktif ? 'Nonaktifkan' : 'Aktifkan'} ${dialog.room.kode_ruang}?`}
      confirmText={dialog.room.status_aktif ? 'Nonaktifkan' : 'Aktifkan'} danger={dialog.room.status_aktif}
      onClose={() => setDialog(null)}
      onConfirm={async () => {
        const room = await api.updateRoom(dialog.room.ruang_id, { status_aktif: !dialog.room.status_aktif })
        refresh(`Ruangan ${room.kode_ruang} berhasil ${room.status_aktif ? 'diaktifkan' : 'dinonaktifkan'}.`)
      }}>
      {dialog.room.status_aktif ? 'Ruangan tidak akan ditampilkan di katalog dan tidak dapat dipesan oleh mahasiswa.' : 'Ruangan akan ditampilkan kembali di katalog dan dapat dipesan oleh mahasiswa.'}
    </Confirm>}
    {dialog?.kind === 'delete' && <Confirm title="Hapus ruangan?" confirmText="Hapus" onClose={() => setDialog(null)}
      onConfirm={async () => {
        await api.deleteRoom(dialog.room.ruang_id)
        refresh(`Ruangan ${dialog.room.kode_ruang} berhasil dihapus.`)
      }}>
      <p>Ruangan <b>{dialog.room.kode_ruang} – {dialog.room.nama_ruang}</b> akan dihapus permanen. Jika ada riwayat pemesanan, nonaktifkan ruangan.</p>
    </Confirm>}
  </div>
}
