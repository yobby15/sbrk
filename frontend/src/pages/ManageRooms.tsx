import { useEffect, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import AdminForm from '../components/AdminForm'
import { Icon } from '../components/Icons'
import RoomCard from '../components/RoomCard'
import RoomFilterFields, { emptyFilters, Facilities, facilityOptions, hasFilters, MobileRoomFilters } from '../components/RoomFilters'
import { Button, Confirm, Notice, PageTitle, Pagination, SuccessText } from '../components/UI'
import { useAction } from '../hooks/useAction'
import { useLoad } from '../hooks/useLoad'
import { useMobile } from '../hooks/useMobile'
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
  const mobile = useMobile()
  // Simpan isian saat rotasi layar memindahkan formulir antara halaman dan dialog.
  const [fields, setFields] = useState({
    kode_ruang: room?.kode_ruang ?? '',
    nama_ruang: room?.nama_ruang ?? '',
    gedung: room?.gedung ?? '',
    lantai: room?.lantai ?? (mobile ? '' : 'Lantai 1'),
    kapasitas: String(room?.kapasitas ?? (mobile ? '' : 40)),
  })
  const [facilities, setFacilities] = useState(room?.fasilitas ?? [])
  const [active, setActive] = useState(room?.status_aktif ?? !mobile)
  const { run, busy, error } = useAction()
  const defaults = mobile ? ['Proyektor', 'Stopkontak', 'AC'] : ['AC', 'Proyektor', 'Stopkontak']
  const options = [...new Set([...defaults, ...facilityOptions(rooms), ...facilities])]
  const buildings = [...new Set(rooms.map(r => r.gedung))]
  const floors = [...new Set(['Lantai 1', 'Lantai 2', 'Lantai 3', ...rooms.map(r => r.lantai)])]

  function field(name: keyof typeof fields) {
    return { name, value: fields[name], onChange: (e: ChangeEvent<HTMLInputElement>) => setFields({ ...fields, [name]: e.target.value }) }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const input: RoomInput = {
      kode_ruang: fields.kode_ruang.trim(),
      nama_ruang: fields.nama_ruang.trim(),
      gedung: fields.gedung.trim(),
      lantai: fields.lantai.trim(),
      kapasitas: Number(fields.kapasitas),
      fasilitas: facilities,
      status_aktif: active,
    }
    run(async () => {
      const saved = room ? await api.updateRoom(room.ruang_id, input) : await api.createRoom(input)
      onSaved(`Ruangan ${saved.kode_ruang} berhasil ${room ? 'diperbarui' : 'ditambahkan'}.`)
    })
  }

  return <AdminForm entity="Ruangan" editing={!!room} busy={busy} error={error} onClose={onClose} onSubmit={submit}>
    <div className="grid grid-cols-1 gap-x-2 gap-y-4 min-[360px]:max-md:grid-cols-2">
      <label className="field">
        <span>Kode ruang</span>
        <input {...field('kode_ruang')} required maxLength={20} pattern="[A-Za-z0-9][A-Za-z0-9._\/\-]*"
          title="Huruf, angka, titik, garis bawah, garis miring, atau tanda hubung, tanpa spasi"
          placeholder="Contoh: A10.02.12" className="control" />
      </label>
      <label className="field">
        <span>Nama ruang</span>
        <input {...field('nama_ruang')} required maxLength={100} placeholder={mobile ? 'Ruang Kuliah 101' : 'Contoh: Ruang Kuliah 101'} className="control" />
      </label>
    </div>
    <div className="grid grid-cols-2 gap-2 md:gap-3">
      <label className="field">
        <span>{mobile ? 'Lokasi' : 'Gedung'}</span>
        <input {...field('gedung')} list="buildings" required maxLength={100} placeholder={mobile ? 'Pilih gedung' : 'Contoh: GKB'} className="control" />
        <datalist id="buildings">{buildings.map(b => <option key={b} value={b} />)}</datalist>
      </label>
      <label className="field">
        <span>Lantai</span>
        <input {...field('lantai')} list="floors" required maxLength={20} placeholder="Pilih lantai" className="control" />
        <datalist id="floors">{floors.map(f => <option key={f} value={f} />)}</datalist>
      </label>
    </div>
    <label className="field">
      <span>Kapasitas</span>
      <input {...field('kapasitas')} type="number" required min={1} max={100000} placeholder="Contoh: 40" className="control" />
    </label>
    <Facilities options={options} value={facilities} onChange={setFacilities} />
    <label className="flex items-center justify-between gap-2 text-sm font-semibold md:justify-start">
      <input type="checkbox" role="switch" name="status_aktif" checked={active} onChange={e => setActive(e.target.checked)} className="room-switch size-4 accent-primary" />
      {mobile ? 'Status ruangan' : 'Aktif dan dapat dipesan mahasiswa'}
    </label>
    {mobile && <p className="flex items-start gap-2 rounded-[10px] bg-[#f3f6fb] px-3 py-3 text-[10px] leading-3">
      <Icon name="info" className="size-3.5" />Aktifkan ruangan agar dapat ditampilkan di katalog dan dapat dipesan oleh mahasiswa.
    </p>}
  </AdminForm>
}

type RoomDialog = { kind: 'form'; room?: Room } | { kind: 'toggle' | 'delete'; room: Room }

export default function ManageRooms() {
  const mobile = useMobile()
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
  const filtering = hasFilters(applied)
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

  const list = <div className="grid min-w-0 grid-cols-1 gap-3.5 md:gap-5">
    <div className="flex flex-col gap-[18px] md:flex-row md:flex-wrap md:items-center md:justify-between md:gap-3">
      <PageTitle title={mobile ? 'Kelola ruangan' : 'Kelola Ruangan'} subtitle={mobile ? 'Atur data ruang kelas' : 'Atur data, fasilitas, dan status ruang kelas.'} />
      <Button className="max-md:min-h-[49px] max-md:justify-start" onClick={() => open({ kind: 'form' })}>
        <Icon name="plus" />{mobile ? 'Tambah ruangan' : 'Tambah Ruangan'}
      </Button>
    </div>
    {mobile ? <div className="mb-2.5 flex min-h-[49px] items-center gap-2 rounded-[10px] border border-[#d9dde0] pl-4 text-muted focus-within:border-primary">
      <Icon name="search" />
      <input type="search" placeholder="Cari kode atau nama ruang" aria-label="Cari kode atau nama ruang"
        className="min-w-0 flex-1 py-3 text-sm text-ink outline-none" maxLength={100} value={filters.q}
        onChange={e => { setFilters({ ...filters, q: e.target.value }); setPage(1) }} />
      <MobileRoomFilters rooms={rooms} value={filters} onChange={next => { setFilters(next); setPage(1) }} />
    </div> : <>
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
    </>}
    <SuccessText>{message}</SuccessText>
    {catalog.error && <Notice onRetry={catalog.reload}>{catalog.error}</Notice>}
    {filtering && matches.error && <Notice onRetry={matches.reload}>{matches.error}</Notice>}
    {results.loading && <Notice>Memuat ruangan…</Notice>}
    {results.data && !count && <Notice>Ruangan tidak ditemukan.</Notice>}
    <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 xl:grid-cols-3">
      {visible?.map(room => <RoomCard key={room.ruang_id} room={room} onDelete={() => open({ kind: 'delete', room })}>
        <div className="card-actions flex flex-wrap justify-between gap-1">
          <button className="text-action" onClick={() => open({ kind: 'form', room })}><Icon name="pen" />Edit</button>
          <button className={`text-action ${room.status_aktif ? 'max-md:text-danger' : 'max-md:text-success'}`} onClick={() => open({ kind: 'toggle', room })}>
            {mobile && <Icon name={room.status_aktif ? 'trash' : 'power'} className="size-3.5" />}
            {room.status_aktif ? 'Nonaktifkan' : 'Aktifkan'}
          </button>
          {!mobile && <button className="danger-action" onClick={() => open({ kind: 'delete', room })}><Icon name="trash" />Hapus</button>}
        </div>
      </RoomCard>)}
    </div>
    <Pagination count={count} perPage={perPage} page={current} onChange={setPage} />
    {dialog?.kind === 'toggle' && <Confirm
      icon={dialog.room.status_aktif ? 'danger' : 'powerbig'}
      title={`${dialog.room.status_aktif ? 'Nonaktifkan' : 'Aktifkan'} ${mobile ? 'ruangan' : dialog.room.kode_ruang}?`}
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

  return <>
    {(!mobile || dialog?.kind !== 'form') && list}
    {dialog?.kind === 'form' && <RoomForm room={dialog.room} rooms={rooms} onClose={() => setDialog(null)}
      onSaved={text => { setDialog(null); reset(); refresh(text) }} />}
  </>
}
