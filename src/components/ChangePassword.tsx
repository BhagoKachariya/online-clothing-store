import { FormEvent, useState } from 'react'
import { ChevronDown, KeyRound } from 'lucide-react'
import { useCustomerAuth } from '../context/CustomerAuthContext'

export default function ChangePassword() {
  const { changePassword } = useCustomerAuth()
  const [form, setForm] = useState({ current: '', next: '' })
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (form.next.length < 8) { setStatus({ ok: false, text: 'New password must be at least 8 characters.' }); return }
    setBusy(true)
    const err = await changePassword(form.current, form.next)
    setBusy(false)
    setStatus(err ? { ok: false, text: err } : { ok: true, text: 'Password changed.' })
    if (!err) setForm({ current: '', next: '' })
  }

  return (
    <details className="group rounded-2xl border border-ink/10 bg-cream">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-2 focus-visible:outline-ink [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2">
          <KeyRound size={16} aria-hidden="true" /> Change password
        </span>
        <ChevronDown size={18} className="transition-transform duration-300 motion-reduce:transition-none group-open:rotate-180" />
      </summary>
      <form onSubmit={submit} className="grid max-w-xl gap-3 border-t border-ink/10 px-5 pb-5 pt-4">
        <input className="input" type="password" autoComplete="current-password" aria-label="Current password" placeholder="Current password" required
          value={form.current} onChange={(e) => setForm({ ...form, current: e.target.value })} />
        <input className="input" type="password" autoComplete="new-password" aria-label="New password" placeholder="New password (8+ characters)" required
          value={form.next} onChange={(e) => setForm({ ...form, next: e.target.value })} />
        {status && <p role="status" className={`text-sm ${status.ok ? 'font-medium text-ink' : 'text-sale'}`}>{status.text}</p>}
        <button type="submit" className="btn w-fit" disabled={busy}>{busy ? 'Updating…' : 'Update password'}</button>
      </form>
    </details>
  )
}
