import { FormEvent, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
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
  const [step, setStep] = useState(0)
  const [showPass, setShowPass] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})

  if (user) return <Navigate to={from} replace />

  const switchMode = (m: Mode) => { setMode(m); setStep(0); setErrors({}) }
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
      <div className="mx-auto grid max-w-4xl items-stretch gap-0 overflow-hidden rounded-xl border border-ink/10 bg-cream-50 md:grid-cols-2">
        <div className="relative h-[600px]">
          <img loading="lazy" src="/images/clothing-banners/hero-1-new-collection.jpg" alt="Clothing store" className="absolute inset-0 h-full w-full object-cover" />
        </div>
        <div className="h-[600px] p-6 sm:p-8">
          <div className="mb-8 text-center">
            <img loading="eager" src={settings.logo || '/images/logo/aurelia-logo.png'} alt={settings.storeName} className="mx-auto block h-20 w-auto sm:h-24" />
            <h1 className="mt-4 text-2xl font-serif">{mode === 'signin' ? 'Sign in to your account' : 'Create your account'}</h1>
            <p className="mt-1.5 text-sm text-ink/55">
              {mode === 'signin' ? 'Welcome back — sign in to see your details and orders.' : `Join ${settings.storeName} for a faster checkout and order history.`}
            </p>
          </div>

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
              <div className="mb-4 grid grid-cols-3 rounded-lg bg-ink/[0.05] p-1 text-sm">
                <button type="button" onClick={() => setStep(0)} className={`rounded-md py-2 transition ${step === 0 ? 'bg-cream font-medium shadow-sm' : 'text-ink/60 hover:text-ink'}`}>Step 1</button>
                <button type="button" onClick={() => setStep(1)} className={`rounded-md py-2 transition ${step === 1 ? 'bg-cream font-medium shadow-sm' : 'text-ink/60 hover:text-ink'}`}>Step 2</button>
                <button type="button" onClick={() => setStep(2)} className={`rounded-md py-2 transition ${step === 2 ? 'bg-cream font-medium shadow-sm' : 'text-ink/60 hover:text-ink'}`}>Step 3</button>
              </div>
            )}
            {mode === 'signin' && (
              <>
                <div>
                  <label htmlFor="user-email" className="mb-1 block text-sm">Email address</label>
                  <input id="user-email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} className={inputCls('email')} placeholder="you@example.com" autoComplete="email" />
                  {err('email')}
                </div>
                  <div>
                  <label htmlFor="user-password" className="mb-1 block text-sm">Password</label>
                  <div className="relative">
                    <input id="user-password" type={showPass ? 'text' : 'password'} value={form.password} onChange={(e) => set('password', e.target.value)} className={`${inputCls('password')} pr-10`}
                      placeholder="••••••••" autoComplete="current-password" />
                    <button type="button" onClick={() => setShowPass((v) => !v)} aria-label={showPass ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink/50 hover:text-ink">
                      {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {err('password')}
                </div>
              </>
            )}
            {mode === 'signup' && step === 0 && (
              <>
                <div>
                  <label htmlFor="user-name" className="mb-1 block text-sm">Full name</label>
                  <input id="user-name" value={form.name} onChange={(e) => set('name', e.target.value)} className={inputCls('name')} placeholder="e.g. Ananya Sharma" autoComplete="name" />
                  {err('name')}
                </div>
                <button type="button" className="btn w-full py-3" onClick={() => setStep(1)}>Next</button>
              </>
            )}
            {mode === 'signup' && step === 1 && (
              <>
                <div>
                  <label htmlFor="user-email" className="mb-1 block text-sm">Email address</label>
                  <input id="user-email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} className={inputCls('email')} placeholder="you@example.com" autoComplete="email" />
                  {err('email')}
                </div>
                <div>
                  <label htmlFor="user-password" className="mb-1 block text-sm">Password</label>
                  <div className="relative">
                    <input id="user-password" type={showPass ? 'text' : 'password'} value={form.password} onChange={(e) => set('password', e.target.value)} className={`${inputCls('password')} pr-10`} placeholder="••••••••" autoComplete="current-password" />
                    <button type="button" onClick={() => setShowPass((v) => !v)} aria-label={showPass ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink/50 hover:text-ink">
                      {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {err('password')}
                </div>
                <div className="flex gap-2">
                  <button type="button" className="btn w-full py-3" onClick={() => setStep(0)}>Back</button>
                  <button type="button" className="btn w-full py-3" onClick={() => setStep(2)}>Next</button>
                </div>
              </>
            )}
            {mode === 'signup' && step === 2 && (
              <>
                <div>
                  <label htmlFor="user-password" className="mb-1 block text-sm">Password</label>
                  <div className="relative">
                    <input id="user-password" type={showPass ? 'text' : 'password'} value={form.password} onChange={(e) => set('password', e.target.value)} className={`${inputCls('password')} pr-10`}
                      placeholder="At least 8 characters" autoComplete="new-password" />
                    <button type="button" onClick={() => setShowPass((v) => !v)} aria-label={showPass ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink/50 hover:text-ink">
                      {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {err('password')}
                </div>
                <div>
                  <label htmlFor="user-confirm" className="mb-1 block text-sm">Confirm password</label>
                  <div className="relative">
                    <input id="user-confirm" type={showConfirm ? 'text' : 'password'} value={form.confirm} onChange={(e) => set('confirm', e.target.value)} className={`${inputCls('confirm')} pr-10`} placeholder="Re-enter your password" autoComplete="new-password" />
                    <button type="button" onClick={() => setShowConfirm((v) => !v)} aria-label={showConfirm ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink/50 hover:text-ink">
                      {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {err('confirm')}
                </div>
                {errors.general && <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{errors.general}</p>}
                <div className="flex gap-2">
                  <button type="button" className="btn w-full py-3" onClick={() => setStep(1)}>Back</button>
                  <button className="btn w-full py-3" type="submit">Create account</button>
                </div>
              </>
            )}
            {mode === 'signin' && errors.general && <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{errors.general}</p>}
            {mode === 'signin' && <button className="btn w-full py-3" type="submit">Sign in</button>}
          </form>

          <p className="mt-6 text-center text-xs text-ink/50">
            {site.loginNote}
          </p>
          <p className="mt-3 text-center text-xs text-ink/60">
            <Link to="/" className="underline hover:text-ink">← Back to store</Link>
          </p>
        </div>
      </div>
    </div>
  )

}

