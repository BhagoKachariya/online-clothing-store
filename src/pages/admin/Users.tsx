import { useState } from 'react'
import { Edit2, Plus, ShieldCheck, Trash2 } from 'lucide-react'
import { useTable } from '../../hooks/useTable'
import { db } from '../../lib/db'
import { useAuth } from '../../context/AuthContext'
import {
  Badge, Card, Confirm, Field, Modal, PageHeader, btnOutline, btnPrimary, cx, focusById, iconBtn, iconBtnDanger, useToast,
} from '../../components/Admin/ui'
import type { AdminRole, AdminUser } from '../../types'

interface Draft { id?: string; name: string; email: string; password: string; role: AdminRole; active: boolean }
const emptyDraft: Draft = { name: '', email: '', password: '', role: 'manager', active: true }

const ERROR_FIELD_ID: Record<string, string> = { name: 'us-name', email: 'us-email', password: 'us-pass' }

const roleTone = (r: AdminRole): 'purple' | 'blue' | 'neutral' => (r === 'owner' ? 'purple' : r === 'manager' ? 'blue' : 'neutral')
const roleLabel = (r: AdminRole) => (r === 'owner' ? 'Owner' : r === 'manager' ? 'Manager' : 'Viewer')

export default function Users() {
  const users = useTable('users')
  const { user: me } = useAuth()
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [confirmDelete, setConfirmDelete] = useState<AdminUser | null>(null)

  const activeOwners = users.filter((u) => u.role === 'owner' && u.active)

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
  const openEdit = (u: AdminUser) => {
    setDraft({ id: u.id, name: u.name, email: u.email, password: '', role: u.role, active: u.active })
    setErrors({})
    setOpen(true)
  }

  const save = async () => {
    const er: Record<string, string> = {}
    if (!draft.name.trim()) er.name = 'Name is required.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(draft.email.trim())) er.email = 'Enter a valid email address.'
    if (!draft.id && draft.password.length < 6) er.password = 'Password must be at least 6 characters.'
    if (draft.id && draft.password && draft.password.length < 6) er.password = 'Password must be at least 6 characters.'
    setErrors(er)
    const first = Object.keys(er)[0]
    if (first) { focusById(ERROR_FIELD_ID[first] ?? 'us-name'); return }

    if (draft.id) {
      const patchBody: Partial<AdminUser> = { name: draft.name.trim(), email: draft.email.trim(), role: draft.role, active: draft.active }
      if (draft.password) patchBody.password = draft.password
      const res = await db.users.update(draft.id, patchBody)
      if ((res as any).error) { setErrors({ email: (res as any).error }); focusById('us-email'); return }
      toast(draft.id === me?.id ? 'Profile updated. Your session will refresh on next sign-in.' : 'Admin updated.')
    } else {
      const res = await db.users.create({ name: draft.name.trim(), email: draft.email.trim(), password: draft.password, role: draft.role, active: draft.active })
      if ((res as any).error) { setErrors({ email: (res as any).error }); focusById('us-email'); return }
      toast(`Admin ${(res as any).user?.email} created.`)
    }
    setOpen(false)
  }

  const toggleActive = async (u: AdminUser) => {
    await db.users.update(u.id, { active: !u.active })
    toast(u.active ? `${u.name} deactivated.` : `${u.name} activated.`, 'info')
  }

  const remove = async (u: AdminUser) => {
    await db.users.remove(u.id)
    toast(`${u.name} removed.`)
  }

  return (
    <div>
      <PageHeader title="Admin users" subtitle={`${users.length} admin account${users.length === 1 ? '' : 's'}`}>
        <button type="button" onClick={openCreate} className={btnPrimary}><Plus size={14} aria-hidden="true" /> Add admin</button>
      </PageHeader>

      <div className="mb-4 flex items-start gap-2 rounded-none border border-amber-800/25 border-l-2 border-l-amber-700 bg-amber-50/50 px-4 py-3 text-xs text-amber-900">
        <ShieldCheck size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
        <p><strong>Demo note:</strong> this storefront has no backend, so admin accounts and passwords live in this browser's storage. Treat roles as a UI preview of permissions — do not reuse a real password here. Inactive accounts cannot sign in.</p>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-ink/10 bg-[#f6f4f0]/60 text-[10px] uppercase tracking-[0.14em] text-ink/50">
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Added</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isMe = u.id === me?.id
                const lastOwner = u.role === 'owner' && u.active && activeOwners.length <= 1
                return (
                  <tr key={u.id} className="border-b border-ink/5 last:border-0 hover:bg-ink/[0.02]">
                    <td className="px-4 py-3">
                      <span className="font-medium">{u.name}</span>
                      {isMe && <span className="ml-2 rounded-none border border-ink/10 bg-ink/[0.04] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-ink/55">You</span>}
                    </td>
                    <td className="px-4 py-3 text-ink/70">{u.email}</td>
                    <td className="px-4 py-3"><Badge tone={roleTone(u.role)}>{roleLabel(u.role)}</Badge></td>
                    <td className="px-4 py-3">
                      <button type="button" onClick={() => toggleActive(u)} disabled={isMe || (lastOwner && u.active)}
                        title={isMe ? 'You cannot deactivate yourself' : lastOwner ? 'At least one active owner is required' : undefined}
                        className={cx(
                          'rounded-none border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none',
                          u.active ? 'border-emerald-800/30 bg-white text-emerald-900 hover:bg-emerald-50' : 'border-ink/20 bg-white text-ink/55 hover:bg-ink/5 hover:text-ink',
                        )}>
                        {u.active ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-ink/55">{new Date(u.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-0.5">
                        <button type="button" onClick={() => openEdit(u)} className={iconBtn} aria-label={`Edit ${u.name}`} title="Edit"><Edit2 size={15} /></button>
                        <button type="button" onClick={() => setConfirmDelete(u)} disabled={isMe || lastOwner}
                          title={isMe ? 'You cannot remove yourself' : lastOwner ? 'At least one active owner is required' : undefined}
                          aria-label={`Remove ${u.name}`} className={cx(iconBtnDanger, 'disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-ink/60')}><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={draft.id ? 'Edit admin' : 'Add admin'}
        footer={<>
          <button type="button" onClick={() => setOpen(false)} className={btnOutline}>Cancel</button>
          <button type="button" onClick={save} className={btnPrimary}>{draft.id ? 'Save changes' : 'Create admin'}</button>
        </>}>
        <div className="space-y-4">
          <Field label="Full name" htmlFor="us-name" error={errors.name}>
            <input id="us-name" data-autofocus className="input" value={draft.name} onChange={(e) => patch({ name: e.target.value })} placeholder="e.g. Neha Sharma" />
          </Field>
          <Field label="Email address" htmlFor="us-email" error={errors.email}>
            <input id="us-email" type="email" className="input" value={draft.email} onChange={(e) => patch({ email: e.target.value })} placeholder="name@example.com" />
          </Field>
          <Field label={draft.id ? 'New password' : 'Password'} htmlFor="us-pass" error={errors.password} hint={draft.id ? 'Leave blank to keep the current password.' : 'At least 6 characters.'}>
            <input id="us-pass" type="password" className="input" value={draft.password} onChange={(e) => patch({ password: e.target.value })} placeholder="••••••••" autoComplete="new-password" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Role" htmlFor="us-role" hint={draft.role === 'owner' ? 'Full access, including admin users.' : draft.role === 'manager' ? 'Day-to-day store operations.' : 'Read-only preview role.'}>
              <select id="us-role" className="input" value={draft.role} onChange={(e) => patch({ role: e.target.value as AdminRole })}>
                <option value="owner">Owner</option>
                <option value="manager">Manager</option>
                <option value="viewer">Viewer</option>
              </select>
            </Field>
            <div className="flex items-end pb-2">
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 cursor-pointer accent-ink" checked={draft.active} onChange={(e) => patch({ active: e.target.checked })} />
                Active (can sign in)
              </label>
            </div>
          </div>
        </div>
      </Modal>

      <Confirm open={!!confirmDelete} title="Remove admin" danger
        message={confirmDelete ? `Remove ${confirmDelete.name} (${confirmDelete.email})? They will lose access immediately.` : ''}
        confirmLabel="Remove admin"
        onConfirm={() => { if (confirmDelete) remove(confirmDelete) }}
        onClose={() => setConfirmDelete(null)} />
    </div>
  )
}
