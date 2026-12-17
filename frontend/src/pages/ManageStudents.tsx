import { useState } from 'react'
import type { FormEvent } from 'react'
import AdminForm from '../components/AdminForm'
import { Icon } from '../components/Icons'
import { Button, Confirm, Notice, PageTitle, Pagination, SuccessText } from '../components/UI'
import { useAction } from '../hooks/useAction'
import { useLoad } from '../hooks/useLoad'
import { useMobile } from '../hooks/useMobile'
import { api } from '../services/api'
import type { NewStudent, User } from '../types'

const perPage = 10
const nimPattern = /^\d{11}$/

interface StudentFormProps {
  student?: User
  onClose: () => void
  onSaved: (message: string) => void
}

function StudentForm({ student, onClose, onSaved }: StudentFormProps) {
  // Akun lama boleh mempertahankan username saat hanya nama atau password diubah.
  const legacy = student && !nimPattern.test(student.username)
  const [nim, setNim] = useState(legacy ? '' : student?.username ?? '')
  const [nama, setNama] = useState(student?.nama ?? '')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const { run, busy, error } = useAction()

  const changes: Partial<NewStudent> = {}
  if (nim && nim !== student?.username) changes.nim = nim
  if (nama.trim() !== student?.nama) changes.nama = nama.trim()
  if (password) changes.password = password
  const passwordTooLong = new TextEncoder().encode(password).length > 72
  const ready = (nimPattern.test(nim) || (legacy && nim === '')) && nama.trim()
    && (password.length >= 6 || (student && !password)) && password === confirm && !passwordTooLong
    && Object.keys(changes).length > 0

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!ready) return
    run(async () => {
      const saved = student
        ? await api.updateStudent(student.user_id, changes)
        : await api.registerStudent({ nim, nama: nama.trim(), password })
      onSaved(`Akun ${saved.nama} (${saved.username}) berhasil ${student ? 'diperbarui' : 'dibuat'}.`)
    })
  }

  return <AdminForm entity="Mahasiswa" editing={!!student} busy={busy} disabled={!ready} submitLabel={student ? 'Simpan' : 'Daftar'}
    onSubmit={submit} onClose={onClose} error={passwordTooLong ? 'Password maksimal 72 byte.' : confirm && password !== confirm ? 'Konfirmasi password tidak sama.' : error}>
    <label className="field">
      <span>{legacy ? 'NIM baru (opsional)' : 'NIM'}</span>
      <input required={!legacy} inputMode="numeric" pattern="\d{11}" maxLength={11} title="NIM terdiri dari 11 digit angka"
        value={nim} onChange={e => setNim(e.target.value)} placeholder="Masukkan NIM 11 digit" className="control" />
      {nim && !nimPattern.test(nim) && <span className="text-xs font-normal text-muted">NIM harus terdiri dari 11 digit angka.</span>}
      {legacy && <span className="text-xs font-normal text-muted">Kosongkan untuk tetap menggunakan username {student.username}.</span>}
    </label>
    <label className="field">
      <span>Nama lengkap</span>
      <input required maxLength={100} value={nama} onChange={e => setNama(e.target.value)} placeholder="Nama lengkap mahasiswa" className="control" />
    </label>
    <label className="field">
      <span>{student ? 'Password baru (opsional)' : 'Password'}</span>
      <input type="password" required={!student} minLength={6} maxLength={72} autoComplete="new-password"
        value={password} onChange={e => setPassword(e.target.value)} placeholder="Minimal 6 karakter" className="control" />
    </label>
    <label className="field">
      <span>Konfirmasi password</span>
      <input type="password" required={!student || !!password} minLength={6} maxLength={72} autoComplete="new-password"
        value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Ulangi password" className="control" />
    </label>
    {student && (changes.nim || changes.password) && <p className="text-xs text-muted">Mahasiswa perlu masuk kembali setelah NIM atau password berubah.</p>}
  </AdminForm>
}

type StudentDialog = { kind: 'form'; student?: User } | { kind: 'delete'; student: User }

export default function ManageStudents() {
  const mobile = useMobile()
  const students = useLoad(api.students, [])
  const [dialog, setDialog] = useState<StudentDialog | null>(null)
  const [message, setMessage] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const needle = query.trim().toLowerCase()
  const results = (students.data ?? []).filter(s => `${s.nama} ${s.username}`.toLowerCase().includes(needle))
  const current = Math.min(page, Math.max(1, Math.ceil(results.length / perPage)))
  const visible = results.slice((current - 1) * perPage, current * perPage)

  function open(next: StudentDialog) {
    setMessage('')
    setDialog(next)
  }

  const list = <div className="grid grid-cols-1 gap-[18px] md:gap-5">
    <PageTitle title={mobile ? 'Kelola mahasiswa' : 'Kelola Mahasiswa'} subtitle={mobile ? 'Atur data akun mahasiswa' : 'Cari mahasiswa, perbarui data, atau daftarkan akun baru.'} />
    <div className="flex min-w-0 flex-col gap-3.5 md:gap-3 lg:flex-row">
      <label className="flex min-h-[49px] min-w-0 items-center gap-2 rounded-[10px] border border-line bg-white px-4 focus-within:border-primary md:min-h-12 md:gap-3 md:rounded-xl lg:flex-1">
        <Icon name="search" />
        <input type="search" value={query} placeholder="Cari nama atau NIM" aria-label="Cari nama atau NIM"
          onChange={e => { setQuery(e.target.value); setPage(1); setMessage('') }} className="min-h-11 min-w-0 flex-1 text-sm outline-none" />
      </label>
      <Button className="max-md:order-first max-md:min-h-[49px] max-md:justify-start" onClick={() => open({ kind: 'form' })}>
        <Icon name="plus" />{mobile ? 'Tambah mahasiswa' : 'Tambah Mahasiswa'}
      </Button>
    </div>
    <SuccessText>{message}</SuccessText>
    {students.loading && <Notice>Memuat mahasiswa…</Notice>}
    {students.error && <Notice onRetry={students.reload}>{students.error}</Notice>}
    {students.data && <section className="md:overflow-hidden md:rounded-2xl md:border md:border-line/60 md:bg-white">
      <h3 className="mb-4 font-semibold md:mb-0 md:border-b md:border-line/60 md:px-5 md:py-4">Daftar mahasiswa <span className="ml-1 rounded-lg bg-tint px-2 py-1 text-sm text-primary">{results.length}</span></h3>
      {results.length === 0 && <Notice>{needle ? 'Mahasiswa tidak ditemukan.' : 'Belum ada mahasiswa.'}</Notice>}
      <ul className="grid min-w-0 grid-cols-1 gap-4 md:gap-0 md:divide-y md:divide-line/60">
        {visible.map(student => <li key={student.user_id} className="mobile-card flex flex-wrap items-center justify-between gap-4 px-5 py-4 md:gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-tint font-semibold text-primary">{student.nama[0].toUpperCase()}</span>
            <div className="min-w-0 wrap-anywhere">
              <h4 className="font-semibold">{student.nama}</h4>
              <p className="text-sm text-muted">{nimPattern.test(student.username) ? 'NIM' : 'Username'}: {student.username}</p>
            </div>
          </div>
          <div className="card-actions ml-auto flex gap-2 max-md:w-full">
            <button className="text-action" onClick={() => open({ kind: 'form', student })}><Icon name="pen" />Edit</button>
            <button className="danger-action" onClick={() => open({ kind: 'delete', student })}><Icon name="trash" />Hapus</button>
          </div>
        </li>)}
      </ul>
    </section>}
    <Pagination count={results.length} perPage={perPage} page={current} onChange={setPage} />
    {dialog?.kind === 'delete' && <Confirm title="Hapus mahasiswa?" confirmText="Hapus" onClose={() => setDialog(null)}
      onConfirm={async () => {
        await api.deleteStudent(dialog.student.user_id)
        setMessage(`Akun ${dialog.student.nama} berhasil dihapus.`)
        students.reload()
      }}>
      <p>Akun <b>{dialog.student.nama} ({dialog.student.username})</b> akan dihapus permanen. Akun dengan riwayat pemesanan tidak dapat dihapus.</p>
    </Confirm>}
  </div>

  return <>
    {(!mobile || dialog?.kind !== 'form') && list}
    {dialog?.kind === 'form' && <StudentForm student={dialog.student} onClose={() => setDialog(null)}
      onSaved={text => {
        setDialog(null)
        setMessage(text)
        setQuery('')
        setPage(1)
        students.reload()
      }} />}
  </>
}
