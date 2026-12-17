import { useEffect, useId, useRef } from 'react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { useAction } from '../hooks/useAction'
import { Icon } from './Icons'

export function PageTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return <div>
    <h2 className="text-2xl font-semibold text-navy max-md:text-xl max-md:leading-tight max-md:font-bold md:text-[28px]">{title}</h2>
    <p className="mt-1.5 text-sm leading-tight md:mt-1 md:leading-5 md:text-muted">{subtitle}</p>
  </div>
}

export function BackTitle({ title, onBack, disabled }: { title: string; onBack: () => void; disabled?: boolean }) {
  return <h2>
    <button type="button" onClick={onBack} disabled={disabled} className="-my-2.5 flex min-h-11 items-center gap-1 text-lg leading-6 font-semibold text-ink">
      <Icon name="back" className="size-4 rotate-90 brightness-25" />{title}
    </button>
  </h2>
}

export function Notice({ children, onRetry }: { children: ReactNode; onRetry?: () => void }) {
  return <div role={onRetry ? 'alert' : 'status'} className="rounded-xl bg-white p-5 text-center text-sm text-muted">
    {children}
    {onRetry && <button type="button" onClick={onRetry} className="ml-2 font-bold text-primary hover:underline">Coba lagi</button>}
  </div>
}

export function ErrorText({ children }: { children: ReactNode }) {
  return children ? <p role="alert" className="rounded-[10px] bg-red-50 p-3 text-sm text-danger">{children}</p> : null
}

export function SuccessText({ children }: { children: ReactNode }) {
  return children ? <p role="status" className="rounded-[10px] bg-green-50 p-3 text-sm text-green-800 wrap-anywhere">{children}</p> : null
}

const variants = {
  primary: 'border-primary bg-primary text-white hover:bg-blue-700',
  line: 'border-primary bg-white text-primary hover:bg-tint',
  danger: 'border-danger bg-danger text-white hover:bg-red-700',
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof variants }

export function Button({ variant = 'primary', className, type = 'button', ...props }: ButtonProps) {
  return <button
    type={type}
    className={`action flex min-h-[41px] items-center justify-center gap-2 rounded-[10px] border px-4 py-2 text-sm font-semibold transition-colors md:min-h-12 md:py-3 md:font-bold ${variants[variant]} ${className ?? ''}`}
    {...props}
  />
}

export function KeyValue({ label, value }: { label: string; value: string }) {
  return <div className="key-value flex justify-between gap-3 text-sm text-ink">
    <span className="shrink-0 text-[#5b667c]">{label}</span>
    <b className="min-w-0 text-right font-semibold wrap-anywhere">{value}</b>
  </div>
}

interface DialogProps {
  title: string
  children: ReactNode
  busy?: boolean
  onClose: () => void
  layout?: 'default' | 'confirm' | 'sheet'
  icon?: string
}

export function Dialog({ title, children, busy, onClose, layout = 'default', icon }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return <dialog
    ref={ref}
    aria-labelledby={titleId}
    data-layout={layout}
    onCancel={event => { event.preventDefault(); if (!busy) onClose() }}
    onClick={event => { if (!busy && event.target === event.currentTarget) onClose() }}
    className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-auto rounded-[22px] bg-white text-ink shadow-2xl"
  >
    <div className="dialog-body grid gap-5 p-5 md:p-7">
      {icon && <Icon name={icon} className={`dialog-icon md:hidden ${icon === 'exit' ? 'p-[5px]' : 'scale-120'}`} />}
      <div className="dialog-title flex items-center justify-between gap-3">
        <h2 id={titleId} className={`text-xl font-bold ${icon === 'exit' ? 'max-md:capitalize' : ''}`}>{title}</h2>
        <button type="button" aria-label="Tutup" disabled={busy} onClick={onClose} className="size-9 shrink-0 rounded-lg text-2xl text-muted hover:bg-tint">×</button>
      </div>
      {children}
    </div>
  </dialog>
}

interface ConfirmProps extends Omit<DialogProps, 'busy'> {
  confirmText: string
  cancelText?: string
  onConfirm: () => Promise<void>
  danger?: boolean
}

export function Confirm({ title, children, onClose, onConfirm, confirmText, cancelText = 'Batal', danger = true, layout = 'confirm', icon = 'danger' }: ConfirmProps) {
  const { run, busy, error } = useAction()
  return <Dialog title={title} onClose={onClose} busy={busy} layout={layout} icon={layout === 'sheet' ? undefined : icon}>
    <div className="confirm-content grid gap-3 text-sm leading-relaxed text-slate-600 wrap-anywhere">{children}</div>
    <ErrorText>{error}</ErrorText>
    <div className="confirm-actions flex gap-3">
      <Button variant="line" className="flex-1" disabled={busy} onClick={onClose}>{cancelText}</Button>
      <Button variant={danger ? 'danger' : 'primary'} className={`flex-1 ${!danger ? 'max-md:border-success max-md:bg-success' : ''}`} disabled={busy}
        onClick={() => run(async () => { await onConfirm(); onClose() })}>
        {busy ? 'Memproses…' : confirmText}
      </Button>
    </div>
  </Dialog>
}

interface PaginationProps {
  count: number
  perPage: number
  page: number
  onChange: (page: number) => void
}

export function Pagination({ count, perPage, page, onChange }: PaginationProps) {
  const pages = Math.ceil(count / perPage)
  if (pages <= 1) return null
  const start = Math.max(1, Math.min(page - 2, pages - 4))
  return <nav aria-label="Halaman hasil" className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
    <span>Menampilkan {(page - 1) * perPage + 1}–{Math.min(page * perPage, count)} dari {count}</span>
    <div className="flex items-center gap-1">
      <button aria-label="Halaman sebelumnya" disabled={page <= 1} onClick={() => onChange(page - 1)} className="grid size-9 place-items-center rounded-lg border border-line bg-white"><Icon name="prev" /></button>
      {Array.from({ length: Math.min(pages, 5) }, (_, index) => start + index).map(number =>
        <button key={number} aria-current={page === number ? 'page' : undefined} onClick={() => onChange(number)}
          className={`h-9 min-w-9 rounded-lg border px-2 ${page === number ? 'border-primary bg-primary text-white' : 'border-line bg-white'}`}>{number}</button>
      )}
      <button aria-label="Halaman berikutnya" disabled={page >= pages} onClick={() => onChange(page + 1)} className="grid size-9 place-items-center rounded-lg border border-line bg-white"><Icon name="next" /></button>
    </div>
  </nav>
}
