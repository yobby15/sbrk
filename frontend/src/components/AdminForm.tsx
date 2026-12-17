import { useLayoutEffect } from 'react'
import type { FormEventHandler, ReactNode } from 'react'
import { useMobile } from '../hooks/useMobile'
import { Icon } from './Icons'
import { BackTitle, Button, Dialog, ErrorText } from './UI'

interface Props {
  entity: 'Ruangan' | 'Mahasiswa'
  editing: boolean
  busy: boolean
  error: string
  disabled?: boolean
  submitLabel?: string
  onClose: () => void
  onSubmit: FormEventHandler<HTMLFormElement>
  children: ReactNode
}

export default function AdminForm({ entity, editing, busy, error, disabled, submitLabel = 'Simpan', onClose, onSubmit, children }: Props) {
  const mobile = useMobile()
  const noun = entity.toLowerCase()
  const title = `${editing ? 'Edit' : 'Tambah'} ${mobile ? noun : entity}`

  useLayoutEffect(() => {
    if (!mobile) return
    window.scrollTo(0, 0)
    return () => window.scrollTo(0, 0)
  }, [mobile])

  const form = <form onSubmit={onSubmit} className="grid grid-cols-1 gap-6 md:gap-4">
    <div className="mobile-card editor-fields grid grid-cols-1 gap-4">
      {mobile && <div className="flex items-center gap-3">
        {entity === 'Ruangan' ? <Icon name="form" className="size-9" /> :
          <span className="grid size-9 place-items-center rounded-md bg-tint"><Icon name="person" className="user-icon size-5" /></span>}
        <div>
          <h3 className="font-semibold">Data {noun}</h3>
          <p className="mt-0.5 text-[10px] text-muted">{editing ? `Perbarui informasi ${noun}` : `Lengkapi informasi ${noun} baru`}</p>
        </div>
      </div>}
      {children}
    </div>
    <ErrorText>{error}</ErrorText>
    <div className="flex gap-2 md:gap-3">
      <Button variant="line" className="flex-1" disabled={busy} onClick={onClose}>Batal</Button>
      <Button type="submit" className="flex-1" disabled={busy || disabled}>{busy ? 'Menyimpan…' : submitLabel}</Button>
    </div>
  </form>

  if (!mobile) return <Dialog title={title} busy={busy} onClose={onClose}>{form}</Dialog>
  return <section className="grid grid-cols-1 gap-[22px]">
    <BackTitle title={title} onBack={onClose} disabled={busy} />
    {form}
  </section>
}
