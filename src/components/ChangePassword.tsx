import { FormEvent, useState } from 'react'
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
    <details className="mt-10 rounded-xl border border-ink/10 bg-cream p-5">
      <summary className="cursor-pointer text-sm font-semibold">Change password</summary>
      <form onSubmit={submit} className="mt-4 grid max-w-md gap-3">
        <input className="input" type="password" autoComplete="current-password" aria-label="Current password" placeholder="Current password" required
          value={form.current} onChange={(e) => setForm({ ...form, current: e.target.value })} />
        <input className="input" type="password" autoComplete="new-password" aria-label="New password" placeholder="New password (8+ characters)" required
          value={form.next} onChange={(e) => setForm({ ...form, next: e.target.value })} />
        {status && <p role="status" className={`text-sm ${status.ok ? 'text-emerald-800' : 'text-sale'}`}>{status.text}</p>}
        <button type="submit" className="btn" disabled={busy}>Update password</button>
      </form>
    </details>
  )
}
