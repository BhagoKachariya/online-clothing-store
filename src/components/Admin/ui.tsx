import { ReactNode, cloneElement, createContext, isValidElement, useCallback, useContext, useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Info, X, XCircle
} from 'lucide-react'
import { Portal, useDialog } from '../Overlay/Overlay'
import type { OrderStatus, ProductStatus, ReviewStatus } from '../../types'

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ')

// ---------------------------------------------------------------- shared recipes

const focusRing = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink'
const controlBase = 'disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none'

const actionBase = 'inline-flex items-center justify-center gap-1.5 rounded-none px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] transition'

export const btnPrimary = cx(
  `${actionBase} border border-ink bg-ink text-white hover:bg-white hover:text-ink`,
  focusRing,
  controlBase,
)
export const btnOutline = cx(
  `${actionBase} border border-ink/30 bg-white text-ink hover:border-ink hover:bg-ink hover:text-white`,
  focusRing,
  controlBase,
)
export const btnDanger = cx(
  `${actionBase} border border-sale/40 bg-white text-sale hover:border-sale hover:bg-sale hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sale`,
  controlBase,
)
export const iconBtn = cx(
  'inline-flex shrink-0 items-center justify-center rounded-none p-2 text-ink/55 transition hover:bg-ink/5 hover:text-ink motion-reduce:transition-none',
  focusRing,
)
export const iconBtnDanger =
  'inline-flex shrink-0 items-center justify-center rounded-none p-2 text-ink/55 transition hover:bg-red-50 hover:text-sale focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sale motion-reduce:transition-none'
export const inputSm =
  'w-full rounded-none border border-ink/25 bg-white px-3 py-2 text-sm outline-none transition focus:border-ink focus-visible:ring-2 focus-visible:ring-ink/10 motion-reduce:transition-none'

/** Move keyboard focus to an element by id (used after validation fails). */
export function focusById(id: string) {
  const el = document.getElementById(id)
  if (el instanceof HTMLElement) el.focus()
}

// ---------------------------------------------------------------- page bits

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-col gap-4 border-b border-ink/10 pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-3xl font-serif font-normal leading-none tracking-tight sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-ink/55">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={cx('rounded-none border border-ink/15 bg-white', className)}>{children}</div>
}

type Tone = 'neutral' | 'green' | 'red' | 'amber' | 'blue' | 'purple'
const TONES: Record<Tone, string> = {
  neutral: 'bg-transparent text-ink/60 border-ink/20',
  green: 'bg-transparent text-emerald-900 border-emerald-800/30',
  red: 'bg-transparent text-sale border-sale/35',
  amber: 'bg-transparent text-amber-900 border-amber-800/35',
  blue: 'bg-transparent text-sky-900 border-sky-800/30',
  purple: 'bg-transparent text-violet-900 border-violet-800/30',
}

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cx('inline-flex items-center whitespace-nowrap rounded-none border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em]', TONES[tone])}>{children}</span>
}

export const orderStatusTone = (s: OrderStatus): Tone =>
  s === 'delivered' ? 'green' : s === 'cancelled' || s === 'refunded' ? 'red' : s === 'pending' ? 'amber' : s === 'shipped' ? 'blue' : 'purple'

export const productStatusTone = (s?: ProductStatus): Tone => (s === 'archived' ? 'neutral' : s === 'draft' ? 'amber' : 'green')
export const productStatusLabel = (s?: ProductStatus) => (s === 'archived' ? 'Archived' : s === 'draft' ? 'Draft' : 'Active')

export const paymentTone = (s: string): Tone => (s === 'paid' ? 'green' : s === 'refunded' ? 'red' : 'amber')
export const reviewTone = (s: ReviewStatus): Tone => (s === 'approved' ? 'green' : s === 'rejected' ? 'red' : 'amber')

export function Field({ label, error, hint, htmlFor, children }: { label: string; error?: string; hint?: string; htmlFor?: string; children: ReactNode }) {
  const errorId = htmlFor && error ? `${htmlFor}-error` : undefined
  const hintId = htmlFor && hint && !error ? `${htmlFor}-hint` : undefined
  let control = children
  // Wire up aria-invalid / aria-describedby automatically for single native controls.
  if (htmlFor && isValidElement<Record<string, unknown>>(children) && typeof children.type === 'string' && ['input', 'select', 'textarea'].includes(children.type)) {
    const describedBy = [errorId, hintId].filter(Boolean).join(' ')
    control = cloneElement(children, {
      'aria-invalid': error ? true : undefined,
      'aria-describedby': describedBy || undefined,
    })
  }
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-ink/55">{label}</label>
      {control}
      {hint && !error && <p id={hintId} className="mt-1.5 text-xs text-ink/50">{hint}</p>}
      {error && <p id={errorId} className="mt-1.5 text-xs text-sale" role="alert">{error}</p>}
    </div>
  )
}

export function EmptyState({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      {icon && <div className="mb-4 text-ink/20" aria-hidden="true">{icon}</div>}
      <p className="font-serif text-2xl">{title}</p>
      {text && <p className="mt-1.5 max-w-sm text-sm text-ink/55">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function StatCard({ label, value, hint, icon, to }: { label: string; value: string; hint?: string; icon?: ReactNode; to?: string }) {
  const inner = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink/45">{label}</p>
        <p className="mt-2 truncate font-serif text-3xl leading-none tabular-nums sm:text-4xl">{value}</p>
        {hint && <p className="mt-2 text-xs text-ink/50">{hint}</p>}
      </div>
      {icon && <div className="border border-ink/10 p-2 text-ink/50" aria-hidden="true">{icon}</div>}
    </div>
  )
  const cls = 'block rounded-none border border-ink/15 bg-white p-5 transition motion-reduce:transition-none'
  if (to) {
    return (
      <Link to={to} className={cx(cls, 'hover:border-ink/45 hover:bg-[#fdfcfa] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink')}>
        {inner}
      </Link>
    )
  }
  return <div className={cls}>{inner}</div>
}

// ---------------------------------------------------------------- modal

export function Modal({ open, onClose, title, children, footer, width = 'max-w-lg', role = 'dialog', describedBy }: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  width?: string
  role?: 'dialog' | 'alertdialog'
  describedBy?: string
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useDialog(open, onClose, panelRef)
  return (
    <Portal>
      <div
        className={cx('fixed inset-0 z-[200] flex items-start justify-center overflow-y-auto p-4 sm:items-center', !open && 'pointer-events-none')}
        aria-hidden={!open}
      >
        <div
          className={cx('fixed inset-0 bg-black/40 transition-opacity duration-200 ease-out motion-reduce:transition-none', open ? 'opacity-100' : 'opacity-0')}
          aria-hidden="true"
          onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}
        />
        <div
          ref={panelRef}
          role={role}
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={describedBy}
          tabIndex={-1}
          className={cx(
            'relative my-6 w-full rounded-none border-t-2 border-t-ink bg-white shadow-2xl outline-none transition-[opacity,transform,visibility] duration-200 ease-out motion-reduce:transition-none',
            open ? 'visible translate-y-0 scale-100 opacity-100' : 'invisible translate-y-2 scale-[0.98] opacity-0',
            width,
          )}
        >
          <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-ink/10 bg-white px-6 py-5">
            <h2 id={titleId} className="text-2xl font-serif font-normal">{title}</h2>
            <button type="button" onClick={onClose} aria-label="Close dialog" className={iconBtn}><X size={18} /></button>
          </div>
          <div className="px-6 py-5">{children}</div>
          {footer && <div className="sticky bottom-0 z-10 flex flex-wrap justify-end gap-2 border-t border-ink/10 bg-[#faf9f7] px-6 py-4">{footer}</div>}
        </div>
      </div>
    </Portal>
  )
}

export function Confirm({ open, title, message, confirmLabel = 'Delete', danger = true, onConfirm, onClose }: {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  danger?: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  const messageId = useId()
  return (
    <Modal open={open} onClose={onClose} title={title} width="max-w-md" role="alertdialog" describedBy={messageId}
      footer={<>
        <button type="button" className={btnOutline} onClick={onClose} data-autofocus>Cancel</button>
        <button type="button"
          className={cx(
            `${actionBase} border text-white`,
            danger ? 'border-sale bg-sale hover:border-red-700 hover:bg-red-700 focus-visible:outline-sale' : 'border-ink bg-ink hover:bg-ink/80 focus-visible:outline-ink',
          )}
          onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</button>
      </>}>
      <div className="flex gap-3">
        {danger && <AlertTriangle size={20} className="mt-0.5 shrink-0 text-sale" aria-hidden="true" />}
        <p id={messageId} className="text-sm text-ink/75">{message}</p>
      </div>
    </Modal>
  )
}

// ---------------------------------------------------------------- toasts

type ToastTone = 'success' | 'error' | 'info'
interface ToastItem { id: number; message: string; tone: ToastTone }
interface ToastCtx { toast: (message: string, tone?: ToastTone) => void }
const ToastContext = createContext<ToastCtx | null>(null)

const TOAST_MS = 4500

function ToastCard({ item, onDismiss }: { item: ToastItem; onDismiss: (id: number) => void }) {
  const [leaving, setLeaving] = useState(false)
  const [paused, setPaused] = useState(false)
  const remaining = useRef(TOAST_MS)
  const startedAt = useRef(0)

  // Auto-dismiss timer that pauses while the toast is hovered or focused.
  useEffect(() => {
    if (paused || leaving) return
    startedAt.current = Date.now()
    const timer = window.setTimeout(() => setLeaving(true), remaining.current)
    return () => {
      window.clearTimeout(timer)
      remaining.current = Math.max(600, remaining.current - (Date.now() - startedAt.current))
    }
  }, [paused, leaving])

  useEffect(() => {
    if (!leaving) return
    const timer = window.setTimeout(() => onDismiss(item.id), 200)
    return () => window.clearTimeout(timer)
  }, [leaving, item.id, onDismiss])

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false) }}
      className={cx(
        'pointer-events-auto flex w-full items-start gap-2.5 rounded-none border border-l-2 px-4 py-3 text-sm shadow-lg transition-[opacity,transform,visibility] duration-200 ease-out motion-reduce:transition-none',
        leaving ? 'invisible translate-y-2 opacity-0' : 'visible translate-y-0 opacity-100',
        item.tone === 'success' && 'border-ink/15 border-l-emerald-700 bg-white text-ink',
        item.tone === 'error' && 'border-ink/15 border-l-sale bg-white text-ink',
        item.tone === 'info' && 'border-ink/15 border-l-ink bg-white text-ink',
      )}
    >
      {item.tone === 'success' && <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-700" aria-hidden="true" />}
      {item.tone === 'error' && <XCircle size={17} className="mt-0.5 shrink-0 text-sale" aria-hidden="true" />}
      {item.tone === 'info' && <Info size={17} className="mt-0.5 shrink-0 text-ink/60" aria-hidden="true" />}
      <span className="min-w-0 flex-1 break-words">{item.message}</span>
      <button
        type="button"
        onClick={() => setLeaving(true)}
        aria-label="Dismiss notification"
        className="-m-1 shrink-0 rounded-none p-1 opacity-60 transition hover:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current motion-reduce:transition-none"
      >
        <X size={14} />
      </button>
    </div>
  )
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const [latest, setLatest] = useState<ToastItem | null>(null)
  const idRef = useRef(0)
  const dismiss = useCallback((id: number) => setItems((cur) => cur.filter((t) => t.id !== id)), [])
  const toast = useCallback((message: string, tone: ToastTone = 'success') => {
    const id = ++idRef.current
    const item: ToastItem = { id, message, tone }
    setLatest(item)
    setItems((cur) => [...cur.slice(-3), item])
  }, [])
  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <Portal>
        <div className="pointer-events-none fixed inset-x-4 bottom-4 z-[300] flex flex-col gap-2 sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-full sm:max-w-sm">
          {items.map((t) => <ToastCard key={t.id} item={t} onDismiss={dismiss} />)}
        </div>
        <div className="sr-only" aria-live="polite" aria-atomic="true">{latest && latest.tone !== 'error' ? latest.message : ''}</div>
        <div className="sr-only" role="alert" aria-atomic="true">{latest?.tone === 'error' ? latest.message : ''}</div>
      </Portal>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const c = useContext(ToastContext)
  if (!c) throw new Error('useToast outside ToastProvider')
  return c
}

// ---------------------------------------------------------------- pagination

export function Pagination({ page, pages, onChange, total }: { page: number; pages: number; onChange: (p: number) => void; total?: number }) {
  if (pages <= 1) return null
  const clamp = (p: number) => Math.max(1, Math.min(pages, p))
  const go = (p: number) => onChange(clamp(p))

  const visible = new Set<number>([1, pages, page])
  for (let i = Math.max(1, page - 1); i <= Math.min(pages, page + 1); i++) visible.add(i)
  const nums = Array.from(visible).sort((a, b) => a - b)

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs text-ink/50">{total != null ? `${total.toLocaleString('en-IN')} items · ` : ''}Page {page} of {pages}</p>
      <div className="flex gap-1">
        <button
          type="button"
          aria-label="Previous page"
          disabled={page <= 1}
          onClick={() => go(page - 1)}
          className={cx(
            'inline-flex items-center gap-1.5 rounded-none border border-ink/20 bg-white px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] transition hover:border-ink hover:bg-ink hover:text-white disabled:opacity-40 disabled:cursor-not-allowed motion-reduce:transition-none',
            focusRing,
            controlBase,
          )}
        >
          <ChevronLeft size={13} aria-hidden="true" /> Prev
        </button>
        {nums.map((n, i) => {
          const prev = nums[i - 1]
          const showEllipsis = prev != null && n - prev > 1
          return (
            <>
              {showEllipsis && (
                <span key={`ellipsis-${n}`} className="px-2 py-1.5 text-xs text-ink/40">…</span>
              )}
              <button
                key={`page-${n}`}
                type="button"
                aria-label={`Page ${n}`}
                aria-current={n === page ? 'page' : undefined}
                onClick={() => go(n)}
                className={cx(
                  'inline-flex items-center justify-center rounded-none border px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none',
                  n === page
                    ? 'border-ink bg-ink text-white'
                    : 'border-ink/20 bg-white text-ink/70 hover:border-ink hover:bg-ink hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed',
                )}
              >
                {n}
              </button>
            </>
          )
        })}
        <button
          type="button"
          aria-label="Next page"
          disabled={page >= pages}
          onClick={() => go(page + 1)}
          className={cx(
            'inline-flex items-center gap-1.5 rounded-none border border-ink/20 bg-white px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] transition hover:border-ink hover:bg-ink hover:text-white disabled:opacity-40 disabled:cursor-not-allowed motion-reduce:transition-none',
            focusRing,
            controlBase,
          )}
        >
          Next <ChevronRight size={13} aria-hidden="true" />
        </button>
      </div>
    </nav>
  )
}
