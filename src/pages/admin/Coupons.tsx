import { useState } from 'react'
import { Edit2, Plus, Ticket, Trash2, Wand2 } from 'lucide-react'
import { useTable } from '../../hooks/useTable'
import { db } from '../../lib/db'
import { money, formatDate, todayInput } from '../../lib/format'
import {
  Badge, Card, Confirm, EmptyState, Field, Modal, PageHeader, btnOutline, btnPrimary, cx, focusById, iconBtn, iconBtnDanger, useToast,
} from '../../components/Admin/ui'
import type { Coupon } from '../../types'

interface Draft {
  id?: string
  code: string
  type: 'percent' | 'fixed'
  value: number
  minSpend: number
  startsAt: string
  expiresAt: string
  usageLimit: number
  active: boolean
}

const emptyDraft: Draft = { code: '', type: 'percent', value: 10, minSpend: 0, startsAt: todayInput(), expiresAt: '', usageLimit: 0, active: true }

const ERROR_FIELD_ID: Record<string, string> = {
  code: 'cp-code',
  value: 'cp-value',
  minSpend: 'cp-min',
  usageLimit: 'cp-limit',
  expiresAt: 'cp-end',
}

function statusOf(c: Coupon): { label: string; tone: 'green' | 'neutral' | 'amber' | 'red' } {
  if (!c.active) return { label: 'Inactive', tone: 'neutral' }
  const today = new Date()
  if (c.startsAt && today < new Date(c.startsAt)) return { label: 'Scheduled', tone: 'amber' }
  if (c.expiresAt) { const end = new Date(c.expiresAt); end.setHours(23, 59, 59, 999); if (today > end) return { label: 'Expired', tone: 'red' } }
  if (c.usageLimit && c.used >= c.usageLimit) return { label: 'Used up', tone: 'amber' }
  return { label: 'Active', tone: 'green' }
}

export default function Coupons() {
  const coupons = useTable('coupons')
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [confirmDelete, setConfirmDelete] = useState<Coupon | null>(null)

  const sorted = [...coupons].sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  const patch = (p: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...p }))
    setErrors((e) => {
      const keys = Object.keys(p).filter((k) => k in e)
      if (!keys.length) return e
      const next = { ...e }
      keys.forEach((k) => delete next[k])
      return next
    })
  }

  const openCreate = () => { setDraft(emptyDraft); setErrors({}); setOpen(true) }
  const openEdit = (c: Coupon) => {
    setDraft({
      id: c.id, code: c.code, type: c.type === 'percent' ? 'percent' : 'fixed', value: c.value, minSpend: c.minSpend,
      startsAt: c.startsAt ? c.startsAt.slice(0, 10) : '', expiresAt: c.expiresAt ? c.expiresAt.slice(0, 10) : '',
      usageLimit: c.usageLimit ?? 0, active: c.active,
    })
    setErrors({})
    setOpen(true)
  }

  const generate = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    let s = ''
    for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)]
    patch({ code: s })
  }

  const save = async () => {
    const er: Record<string, string> = {}
    const code = draft.code.trim().toUpperCase()
    if (!code) er.code = 'Code is required.'
    else if (!/^[A-Z0-9_-]+$/.test(code)) er.code = 'Use letters, numbers, hyphens or underscores only.'
    else if (coupons.some((c) => c.id !== draft.id && c.code.toUpperCase() === code)) er.code = 'This code already exists.'
    if (!(draft.value > 0)) er.value = 'Enter a value greater than 0.'
    if (draft.type === 'percent' && draft.value > 100) er.value = 'Percentage cannot exceed 100.'
    if (draft.minSpend < 0) er.minSpend = 'Cannot be negative.'
    if (draft.startsAt && draft.expiresAt && draft.startsAt > draft.expiresAt) er.expiresAt = 'Expiry must be after the start date.'
    if (draft.usageLimit < 0) er.usageLimit = 'Cannot be negative.'
    setErrors(er)
    const first = Object.keys(er)[0]
    if (first) { focusById(ERROR_FIELD_ID[first] ?? 'cp-code'); return }

    const payload = {
      code, type: draft.type, value: draft.value, minSpend: draft.minSpend,
      startsAt: draft.startsAt || undefined, expiresAt: draft.expiresAt || undefined,
      usageLimit: draft.usageLimit > 0 ? draft.usageLimit : undefined, active: draft.active,
    }
    if (draft.id) {
      await db.coupons.update(draft.id, payload)
      toast('Coupon updated.')
    } else {
      const created = await db.coupons.create(payload)
      if (!created) { setErrors({ code: 'This code already exists.' }); focusById('cp-code'); return }
      toast(`Coupon ${created.code} created.`)
    }
    setOpen(false)
  }

  return (
    <div>
      <PageHeader title="Coupons" subtitle="Discount codes customers can apply in the cart and at checkout.">
        <button type="button" onClick={openCreate} className={btnPrimary}><Plus size={14} aria-hidden="true" /> New coupon</button>
      </PageHeader>

      <Card className="overflow-hidden">
        {sorted.length === 0 ? (
          <EmptyState icon={<Ticket size={30} />} title="No coupons yet" text="Create a discount code for your storefront."
            action={<button type="button" onClick={openCreate} className={btnPrimary}>New coupon</button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-ink/10 bg-[#f6f4f0]/60 text-[10px] uppercase tracking-[0.14em] text-ink/50">
                  <th className="px-4 py-3 font-medium">Code</th>
                  <th className="px-4 py-3 font-medium">Discount</th>
                  <th className="px-4 py-3 text-right font-medium">Min spend</th>
                  <th className="px-4 py-3 font-medium">Validity</th>
                  <th className="px-4 py-3 text-center font-medium">Used</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((c) => {
                  const st = statusOf(c)
                  return (
                    <tr key={c.id} className="border-b border-ink/5 last:border-0 hover:bg-ink/[0.02]">
                      <td className="px-4 py-3"><span className="rounded-none border border-ink/10 bg-ink/[0.04] px-2 py-1 font-mono text-xs font-semibold tracking-wider">{c.code}</span></td>
                      <td className="px-4 py-3 font-medium">{c.type === 'percent' ? `${c.value}% off` : `${money(c.value)} off`}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{c.minSpend > 0 ? money(c.minSpend) : '—'}</td>
                      <td className="px-4 py-3 text-xs text-ink/60">
                        {c.startsAt || c.expiresAt ? (
                          <>{c.startsAt ? formatDate(c.startsAt) : 'Always'} → {c.expiresAt ? formatDate(c.expiresAt) : 'No expiry'}</>
                        ) : 'Always active'}
                      </td>
                      <td className="px-4 py-3 text-center tabular-nums">{c.used}{c.usageLimit ? ` / ${c.usageLimit}` : ''}</td>
                      <td className="px-4 py-3"><Badge tone={st.tone}>{st.label}</Badge></td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" onClick={async () => { await db.coupons.update(c.id, { active: !c.active }); toast(c.active ? 'Coupon deactivated.' : 'Coupon activated.', 'info') }}
                            className="rounded-none border border-ink/20 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors hover:border-ink hover:bg-ink hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none">{c.active ? 'Deactivate' : 'Activate'}</button>
                          <button type="button" onClick={() => openEdit(c)} className={iconBtn} aria-label={`Edit ${c.code}`} title="Edit"><Edit2 size={15} /></button>
                          <button type="button" onClick={() => setConfirmDelete(c)} className={iconBtnDanger} aria-label={`Delete ${c.code}`} title="Delete"><Trash2 size={15} /></button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={draft.id ? 'Edit coupon' : 'New coupon'}
        footer={<>
          <button type="button" onClick={() => setOpen(false)} className={btnOutline}>Cancel</button>
          <button type="button" onClick={save} className={btnPrimary}>{draft.id ? 'Save changes' : 'Create coupon'}</button>
        </>}>
        <div className="space-y-4">
          <Field label="Coupon code" htmlFor="cp-code" error={errors.code} hint="Customers enter this at checkout. Case-insensitive.">
            <div className="flex items-stretch gap-2">
              <input id="cp-code" data-autofocus className="input font-mono uppercase" value={draft.code}
                onChange={(e) => patch({ code: e.target.value.toUpperCase() })} placeholder="SUMMER15"
                aria-invalid={errors.code ? true : undefined}
                aria-describedby={errors.code ? 'cp-code-error' : 'cp-code-hint'} />
              <button type="button" onClick={generate} className={cx(btnOutline, 'shrink-0')}><Wand2 size={13} aria-hidden="true" /> Generate</button>
            </div>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Discount type" htmlFor="cp-type">
              <select id="cp-type" className="input" value={draft.type} onChange={(e) => patch({ type: e.target.value as Draft['type'] })}>
                <option value="percent">Percentage (%)</option>
                <option value="fixed">Flat amount</option>
              </select>
            </Field>
            <Field label={draft.type === 'percent' ? 'Percentage off' : 'Amount off'} htmlFor="cp-value" error={errors.value}>
              <input id="cp-value" type="number" min={0} max={draft.type === 'percent' ? 100 : undefined} className="input" value={draft.value} onChange={(e) => patch({ value: Number(e.target.value) || 0 })} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Minimum order value (₹)" htmlFor="cp-min" error={errors.minSpend} hint="0 = no minimum.">
              <input id="cp-min" type="number" min={0} className="input" value={draft.minSpend} onChange={(e) => patch({ minSpend: Number(e.target.value) || 0 })} />
            </Field>
            <Field label="Total usage limit" htmlFor="cp-limit" error={errors.usageLimit} hint="0 = unlimited.">
              <input id="cp-limit" type="number" min={0} className="input" value={draft.usageLimit} onChange={(e) => patch({ usageLimit: Math.max(0, Math.floor(Number(e.target.value) || 0)) })} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Starts on" htmlFor="cp-start" hint="Leave empty to start immediately.">
              <input id="cp-start" type="date" className="input" value={draft.startsAt} onChange={(e) => patch({ startsAt: e.target.value })} />
            </Field>
            <Field label="Expires on" htmlFor="cp-end" error={errors.expiresAt} hint="Leave empty for no expiry.">
              <input id="cp-end" type="date" className="input" value={draft.expiresAt} onChange={(e) => patch({ expiresAt: e.target.value })} />
            </Field>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4 cursor-pointer accent-ink" checked={draft.active} onChange={(e) => patch({ active: e.target.checked })} />
            Active
          </label>
        </div>
      </Modal>

      <Confirm open={!!confirmDelete} title="Delete coupon" danger
        message={confirmDelete ? `Delete coupon ${confirmDelete.code}? Customers will no longer be able to use it.` : ''}
        onConfirm={async () => { if (confirmDelete) { await db.coupons.remove(confirmDelete.id); toast('Coupon deleted.') } }}
        onClose={() => setConfirmDelete(null)} />
    </div>
  )
}
