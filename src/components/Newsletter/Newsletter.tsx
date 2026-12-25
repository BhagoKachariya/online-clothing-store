import { useText } from '../../hooks/useContent'
import { FormEvent, useState } from 'react'

export default function Newsletter() {
  const t = useText()
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'error' | 'done'>('idle')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { setState('done'); setEmail('') } else setState('error')
  }
  return (
    <section className="bg-cream-200 py-16 text-center">
      <div className="container-page">
        <h2 className="text-3xl md:text-4xl">{t('Newsletter.1')}</h2>
        <p className="mt-2 text-ink/70">{t('Newsletter.2')}</p>
        {state === 'done' ? (
          <p role="status" className="mt-6 text-lg">{t('Newsletter.3')}</p>
        ) : (
          <form onSubmit={submit} noValidate className="mx-auto mt-6 flex max-w-md flex-col gap-2 sm:flex-row">
            <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setState('idle') }} className="input bg-cream"
              placeholder={t('Newsletter.4')} aria-label="Email address" aria-invalid={state === 'error'} />
            <button className="btn" type="submit">{t('Newsletter.5')}</button>
          </form>
        )}
        {state === 'error' && <p role="alert" className="mt-2 text-sm text-sale">{t('Newsletter.6')}</p>}
      </div>
    </section>
  )
}

