import { FormEvent, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useCustomerAuth } from '../context/CustomerAuthContext'
import { useTable } from '../hooks/useTable'
import { useSite } from '../hooks/useHome'

type Mode = 'signin' | 'signup'

export default function Login() {
  const { user, signIn, signUp } = useCustomerAuth()
  const settings = useTable('settings')
  const site = useSite()
  const navigate = useNavigate()
  const location = useLocation()
  const rawFrom = (location.state as { from?: string } | null)?.from
  const from = rawFrom && rawFrom.startsWith('/') && !rawFrom.startsWith('//') && !rawFrom.startsWith('/admin') ? rawFrom : '/account'

  const [mode, setMode] = useState<Mode>('signin')
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})

  if (user) return <Navigate to={from} replace />

  const switchMode = (m: Mode) => { setMode(m); setErrors({}) }
  const set = (k: keyof typeof form, v: string) => {
    setForm((f) => ({ ...f, [k]: v }))
    setErrors((e) => ({ ...e, [k]: '', general: '' }))
  }

  const validate = () => {
    const er: Record<string, string> = {}
    if (mode === 'signup' && form.name.trim().length < 2) er.name = 'Enter your full name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) er.email = 'Enter a valid email address.'
    if (mode === 'signup' && !/^[0-9+\-\s]{10,15}$/.test(form.phone.trim())) er.phone = 'Enter a valid phone number.'
    if (!form.password) er.password = 'Enter your password.'
    else if (mode === 'signup' && form.password.length < 8) er.password = 'Password must be at least 8 characters.'
    if (mode === 'signup' && form.confirm !== form.password) er.confirm = 'Passwords do not match.'
    setErrors(er)
    return Object.keys(er).length === 0
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    const err = mode === 'signin'
      ? await signIn(form.email, form.password)
      : await signUp({ name: form.name, email: form.email, phone: form.phone, password: form.password })
    if (err) {
      setErrors({ general: err })
      return
    }
    navigate(from, { replace: true })
  }

  const err = (k: string) => errors[k] ? <p role="alert" className="mt-1 text-xs text-sale">{errors[k]}</p> : null
  const inputCls = (k: string) => `input ${errors[k] ? '!border-sale' : ''}`

  return (
    <div className="container-page py-14 sm:py-20">
      <div className="mx-auto max-w-md">
        <div className="mb-8 text-center">
          <span className="font-serif text-3xl tracking-[0.2em]">{settings.storeName.toUpperCase()}</span>
          <h1 className="mt-4 text-2xl font-serif">{mode === 'signin' ? 'Sign in to your account' : 'Create your account'}</h1>
          <p className="mt-1.5 text-sm text-ink/55">
            {mode === 'signin' ? 'Welcome back â€” sign in to see your details and orders.' : `Join ${settings.storeName} for a faster checkout and order history.`}
          </p>
        </div>

        <div className="rounded-xl border border-ink/10 bg-cream-50 p-6 sm:p-8">
          <div className="mb-6 grid grid-cols-2 rounded-lg bg-ink/[0.05] p-1 text-sm">
            <button type="button" onClick={() => switchMode('signin')}
              className={`rounded-md py-2 transition ${mode === 'signin' ? 'bg-cream font-medium shadow-sm' : 'text-ink/60 hover:text-ink'}`}>
              Sign in
            </button>
            <button type="button" onClick={() => switchMode('signup')}
              className={`rounded-md py-2 transition ${mode === 'signup' ? 'bg-cream font-medium shadow-sm' : 'text-ink/60 hover:text-ink'}`}>
              Create account
            </button>
          </div>

          <form onSubmit={submit} noValidate className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label htmlFor="user-name" className="mb-1 block text-sm">Full name</label>
                <input id="user-name" value={form.name} onChange={(e) => set('name', e.target.value)} className={inputCls('name')} placeholder="e.g. Ananya Sharma" autoComplete="name" />
                {err('name')}
              </div>
            )}
            <div>
              <label htmlFor="user-email" className="mb-1 block text-sm">Email address</label>
              <input id="user-email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} className={inputCls('email')} placeholder="you@example.com" autoComplete="email" />
              {err('email')}
            </div>
            {mode === 'signup' && (
              <div>
                <label htmlFor="user-phone" className="mb-1 block text-sm">Phone number</label>
                <input id="user-phone" type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} className={inputCls('phone')} placeholder="98765 43210" autoComplete="tel" />
                {err('phone')}
              </div>
            )}
            <div>
              <label htmlFor="user-password" className="mb-1 block text-sm">Password</label>
              <input id="user-password" type="password" value={form.password} onChange={(e) => set('password', e.target.value)} className={inputCls('password')}
                placeholder={mode === 'signup' ? 'At least 6 characters' : 'â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢'} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
              {err('password')}
            </div>
            {mode === 'signup' && (
              <div>
                <label htmlFor="user-confirm" className="mb-1 block text-sm">Confirm password</label>
                <input id="user-confirm" type="password" value={form.confirm} onChange={(e) => set('confirm', e.target.value)} className={inputCls('confirm')} placeholder="Re-enter your password" autoComplete="new-password" />
                {err('confirm')}
              </div>
            )}
            {errors.general && <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{errors.general}</p>}
            <button className="btn w-full py-3" type="submit">
              {mode === 'signin' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-ink/50">
            {site.loginNote}
          </p>
          <p className="mt-3 text-center text-xs text-ink/60">
            <Link to="/" className="underline hover:text-ink">â† Back to store</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

