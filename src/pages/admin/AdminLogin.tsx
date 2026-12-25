import { FormEvent, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useTable } from '../../hooks/useTable'

export default function AdminLogin() {
  const settings = useTable('settings')
  const logo = settings.logo || '/images/logo/aurelia-logo.png'

  const { loginError, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const stateFrom = (location.state as { from?: string } | null)?.from
  const from = stateFrom && stateFrom.startsWith('/admin') && stateFrom !== '/admin/login' ? stateFrom : '/admin'

  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const errorId = 'admin-login-error'

  if (user) return <Navigate to={from} replace />

  const change = (key: 'email' | 'password', value: string) => {
    setForm((f) => ({ ...f, [key]: value }))
    if (error) setError('')
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!form.email.trim()) {
      setError('Enter your email address.')
      emailRef.current?.focus()
      return
    }
    if (!form.password) {
      setError('Enter your password.')
      passwordRef.current?.focus()
      return
    }
    const err = await loginError(form.email.trim(), form.password)
    if (err) {
      setError(err)
      passwordRef.current?.focus()
      passwordRef.current?.select()
      return
    }
    navigate(from, { replace: true })
  }


  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f6f4f0] px-5 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <img src={logo} alt={settings.storeName} className="mx-auto block h-18 w-auto sm:h-20" />
          <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.24em] text-ink/45">Admin panel</p>
        </div>
        <div className="rounded-none border border-ink/15 border-t-2 border-t-ink bg-white p-6 sm:p-8">
          <div className="mb-6 border-b border-ink/10 pb-5">
            <h1 className="font-serif text-2xl font-normal leading-none">Admin sign in</h1>
            <p className="mt-2 text-sm text-ink/55">Sign in to manage products, orders and store settings.</p>
          </div>
          <form onSubmit={submit} noValidate className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-ink/55">Email address</label>
              <input
                ref={emailRef}
                id="admin-email"
                type="email"
                value={form.email}
                onChange={(e) => change('email', e.target.value)}
                className="input"
                placeholder="you@example.com"
                autoComplete="username"
                autoFocus
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
              />
            </div>
            <div>
              <label htmlFor="admin-password" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-ink/55">Password</label>
              <div className="relative">
                <input
                  ref={passwordRef}
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => change('password', e.target.value)}
                  className="input pr-12"
                  placeholder="••••••••"
                  autoComplete="current-password"
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? errorId : undefined}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-none text-ink/50 transition-colors hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
                >
                  {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                </button>
              </div>
            </div>
            {error && <p id={errorId} role="alert" className="rounded-none border border-sale/25 border-l-2 border-l-sale bg-red-50/60 px-3 py-2 text-xs text-sale">{error}</p>}
            <button className="btn w-full py-3" type="submit">Sign in to admin</button>
          </form>
          <div className="mt-6 space-y-2 border-t border-ink/10 pt-4 text-center text-xs text-ink/55">
            <p>
              <Link to="/" className="inline-flex items-center gap-1 rounded-none underline underline-offset-2 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
                <ArrowLeft size={12} aria-hidden="true" /> Back to store
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}
