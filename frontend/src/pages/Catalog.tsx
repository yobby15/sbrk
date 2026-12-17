import { useState } from 'react'
import type { FormEvent, InputHTMLAttributes } from 'react'
import RoomCard from '../components/RoomCard'
import RoomFilterFields, { emptyFilters, hasFilters, MobileRoomFilters } from '../components/RoomFilters'
import { Icon } from '../components/Icons'
import { Button, ErrorText, Notice, PageTitle } from '../components/UI'
import { useLoad } from '../hooks/useLoad'
import { useMobile } from '../hooks/useMobile'
import { api } from '../services/api'
import { defaultTime, displayDate, timeError, todayInJakarta } from '../time'
import type { Room, RoomFilters, RoomSearch } from '../types'

interface Props {
  search: RoomSearch | null
  onSearch: (search: RoomSearch | null) => void
  onBook: (room: Room) => void
}

function TimeField({ muted, ...props }: InputHTMLAttributes<HTMLInputElement> & { value: string; muted: boolean }) {
  const date = props.type === 'date'
  return <span className="time-field">
    <input {...props} className="control" required />
    <span aria-hidden="true" className={`flex w-full items-center justify-between gap-2 font-normal md:hidden ${muted ? 'text-muted' : ''}`}>
      {date ? (props.value ? displayDate(props.value) : 'Pilih tanggal') : props.value || '--:--'}
      <Icon name={date ? 'calendar' : 'clock'} className={`size-3.5 ${muted ? 'opacity-60' : ''}`} />
    </span>
  </span>
}

export default function Catalog({ search, onSearch, onBook }: Props) {
  const mobile = useMobile()
  const newTime = () => mobile ? { ...defaultTime(), tanggal: '' } : defaultTime()
  const [time, setTime] = useState(() => search?.time ?? newTime())
  const [filters, setFilters] = useState(search?.filters ?? emptyFilters)
  const [browse, setBrowse] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const catalog = useLoad(() => api.rooms(), [])
  const available = useLoad(search ? () => api.availableRooms(search) : null, [search])
  const browseFilters = mobile && browse && hasFilters(filters) ? filters : null
  const filtered = useLoad(browseFilters ? () => api.rooms(browseFilters) : null, [browseFilters])
  const results = search ? available : browseFilters ? filtered : catalog
  const validation = timeError(time)

  function submit(event: FormEvent) {
    event.preventDefault()
    const error = timeError(time)
    setSubmitError(error)
    if (!error) onSearch({ time, filters })
  }

  function applyFilters(next: RoomFilters) {
    setFilters(next)
    const validTime = !timeError(time)
    setBrowse(!validTime)
    onSearch(validTime ? { time, filters: next } : null)
  }

  function reset() {
    setTime(newTime())
    setFilters(emptyFilters)
    setBrowse(false)
    setSubmitError('')
    onSearch(null)
  }

  return <div className="grid min-w-0 grid-cols-1 gap-5">
    {!mobile && <PageTitle title="Dashboard Mahasiswa" subtitle="Cari ruangan kelas dan lakukan pemesanan sesuai kebutuhanmu." />}
    <section className="text-white md:rounded-[24px] md:bg-gradient-to-b md:from-[#153885] md:to-primary md:p-5 lg:p-7">
      <div className="flex items-center justify-between">
        <h2 className="text-xl leading-[25px] font-bold md:text-2xl md:font-semibold">{mobile ? 'Katalog ruang' : 'Cari Ruangan'}</h2>
        {mobile && <div className="-my-2.5">
          <MobileRoomFilters rooms={catalog.data ?? []} value={filters} onChange={applyFilters}
            onBrowse={() => { reset(); setBrowse(true) }} />
        </div>}
      </div>
      <p className="mt-1.5 mb-[19px] max-w-[310px] text-sm leading-[17px] md:mt-1 md:mb-5 md:max-w-none md:leading-5">
        {mobile ? 'Pilih tanggal dan jam untuk melihat ruang yang masih kosong' : 'Pilih tanggal dan jam dalam WIB. Durasi maksimal 2 jam per pemesanan.'}
      </p>
      <form className="grid gap-[18px] rounded-[20px] bg-white px-[13px] py-5 text-navy md:gap-4 md:rounded-xl md:p-4 lg:p-6"
        onSubmit={submit} onChange={() => { setSubmitError(''); setBrowse(false); if (search) onSearch(null) }}>
        <div className="grid grid-cols-2 gap-x-3 gap-y-4 md:gap-y-3 lg:grid-cols-[1.2fr_1fr_1fr]">
          <label className="field col-span-2 lg:col-span-1">
            Tanggal
            <TimeField type="date" min={todayInJakarta()} value={time.tanggal} muted={!time.tanggal}
              onChange={e => setTime({ ...time, tanggal: e.target.value })} />
          </label>
          <label className="field">
            Jam mulai
            <TimeField type="time" value={time.jam_mulai} muted={!time.tanggal}
              onChange={e => setTime({ ...time, jam_mulai: e.target.value })} />
          </label>
          <label className="field">
            Jam selesai
            <TimeField type="time" value={time.jam_selesai} muted={!time.tanggal}
              onChange={e => setTime({ ...time, jam_selesai: e.target.value })} />
          </label>
        </div>
        <ErrorText>{(!mobile || time.tanggal) && (validation || submitError)}</ErrorText>
        {!mobile && <RoomFilterFields rooms={catalog.data ?? []} value={filters} onChange={setFilters} />}
        <div className="flex flex-wrap justify-end gap-3">
          {!mobile && <button type="button" className="text-action" onClick={reset}>Reset pencarian</button>}
          <Button type="submit" disabled={!!validation || available.loading} className="min-w-36 max-md:w-full">Cari ruang</Button>
        </div>
      </form>
    </section>
    {(!mobile || search || browse) && <>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 md:mt-0">
        <h3 className="text-lg leading-6 font-semibold md:leading-7">{search ? (mobile ? 'Ruangan tersedia' : 'Ruang tersedia') : 'Katalog ruang'}</h3>
        {mobile ? <button className="-my-2 min-h-10 min-w-11 text-xs font-medium text-primary" onClick={reset}>Reset</button> : <span className="text-sm text-muted">
          {search ? `${displayDate(search.time.tanggal)} · ${search.time.jam_mulai}–${search.time.jam_selesai} WIB` : 'Cari berdasarkan waktu untuk memesan.'}
        </span>}
      </div>
      {results.loading && <Notice>Memuat ruangan…</Notice>}
      {results.error && <Notice onRetry={results.reload}>{results.error}</Notice>}
      {results.data?.length === 0 && <Notice>{search || browseFilters ? 'Tidak ada ruangan yang tersedia untuk pencarian ini.' : 'Belum ada ruangan aktif.'}</Notice>}
      <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 xl:grid-cols-3">
        {results.data?.map(room => <RoomCard key={room.ruang_id} room={room} date={time.tanggal} onBook={search ? onBook : undefined} />)}
      </div>
    </>}
  </div>
}
