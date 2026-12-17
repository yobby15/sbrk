import { useState } from 'react'
import type { FormEvent } from 'react'
import RoomCard from '../components/RoomCard'
import RoomFilterFields, { emptyFilters } from '../components/RoomFilters'
import { Button, ErrorText, Notice, PageTitle } from '../components/UI'
import { useLoad } from '../hooks/useLoad'
import { api } from '../services/api'
import { defaultTime, displayDate, timeError, todayInJakarta } from '../time'
import type { Room, RoomSearch } from '../types'

interface Props {
  search: RoomSearch | null
  onSearch: (search: RoomSearch | null) => void
  onBook: (room: Room) => void
}

export default function Catalog({ search, onSearch, onBook }: Props) {
  const [time, setTime] = useState(() => search?.time ?? defaultTime())
  const [filters, setFilters] = useState(search?.filters ?? emptyFilters)
  const [submitError, setSubmitError] = useState('')
  const catalog = useLoad(() => api.rooms(), [])
  const available = useLoad(search ? () => api.availableRooms(search) : null, [search])
  const results = search ? available : catalog
  const validation = timeError(time)

  function submit(event: FormEvent) {
    event.preventDefault()
    const error = timeError(time)
    setSubmitError(error)
    if (!error) onSearch({ time, filters })
  }

  function reset() {
    setTime(defaultTime())
    setFilters(emptyFilters)
    setSubmitError('')
    onSearch(null)
  }

  return <div className="grid min-w-0 gap-5">
    <PageTitle title="Dashboard Mahasiswa" subtitle="Cari ruangan kelas dan lakukan pemesanan sesuai kebutuhanmu." />
    <section className="rounded-[24px] bg-gradient-to-b from-[#153885] to-primary p-5 text-white lg:p-7">
      <h2 className="text-2xl font-semibold">Cari Ruangan</h2>
      <p className="mb-5 mt-1 text-sm">Pilih tanggal dan jam dalam WIB. Durasi maksimal 2 jam per pemesanan.</p>
      <form className="grid gap-4 rounded-xl bg-white p-4 text-navy lg:p-6" onSubmit={submit}
        onChange={() => { setSubmitError(''); if (search) onSearch(null) }}>
        <div className="grid gap-3 min-[360px]:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr]">
          <label className="field min-[360px]:col-span-2 lg:col-span-1">
            Tanggal
            <input type="date" required min={todayInJakarta()} value={time.tanggal}
              onChange={e => setTime({ ...time, tanggal: e.target.value })} className="control" />
          </label>
          <label className="field">
            Jam mulai
            <input type="time" required value={time.jam_mulai}
              onChange={e => setTime({ ...time, jam_mulai: e.target.value })} className="control" />
          </label>
          <label className="field">
            Jam selesai
            <input type="time" required value={time.jam_selesai}
              onChange={e => setTime({ ...time, jam_selesai: e.target.value })} className="control" />
          </label>
        </div>
        <ErrorText>{validation || submitError}</ErrorText>
        <RoomFilterFields rooms={catalog.data ?? []} value={filters} onChange={setFilters} />
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" className="text-action" onClick={reset}>Reset pencarian</button>
          <Button type="submit" disabled={!!validation || available.loading} className="min-w-36">Cari ruang</Button>
        </div>
      </form>
    </section>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-lg font-semibold">{search ? 'Ruang tersedia' : 'Katalog ruang'}</h3>
      <span className="text-sm text-muted">
        {search ? `${displayDate(search.time.tanggal)} · ${search.time.jam_mulai}–${search.time.jam_selesai} WIB` : 'Cari berdasarkan waktu untuk memesan.'}
      </span>
    </div>
    {results.loading && <Notice>Memuat ruangan…</Notice>}
    {results.error && <Notice onRetry={results.reload}>{results.error}</Notice>}
    {results.data?.length === 0 && <Notice>{search ? 'Tidak ada ruangan yang tersedia untuk pencarian ini.' : 'Belum ada ruangan aktif.'}</Notice>}
    <div className="grid min-w-0 gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {results.data?.map(room => <RoomCard key={room.ruang_id} room={room} date={time.tanggal} onBook={search ? onBook : undefined} />)}
    </div>
  </div>
}
