import { FormEvent, useState } from 'react'
import { useContact, usePolicies, useSizeGuide } from '../hooks/useHome'
import { useTable } from '../hooks/useTable'
import { fillTemplate, policyVars } from '../lib/storefront'

export default function Contact() {
  const contact = useContact()
  const policies = usePolicies()
  const sizeGuide = useSizeGuide()
  const settings = useTable('settings')
  const vars = policyVars(settings)
  const rows = sizeGuide.rows ?? []
  const sr = policies.shippingReturns
  const blocks = sr ? [sr.shipping, sr.returns, sr.exchanges].filter(Boolean) : []

  const [f, setF] = useState({ name: '', email: '', message: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [sent, setSent] = useState(false)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const er: Record<string, string> = {}
    if (!f.name.trim()) er.name = 'Enter your name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email)) er.email = 'Enter a valid email address.'
    if (f.message.trim().length < 10) er.message = 'Write at least 10 characters.'
    setErrors(er)
    if (!Object.keys(er).length) { setSent(true); setF({ name: '', email: '', message: '' }) }
  }
  const field = (k: 'name' | 'email' | 'message', label: string) => (
    <div>
      <label htmlFor={k} className="mb-1 block text-sm">{label}</label>
      {k === 'message'
        ? <textarea id={k} rows={5} className={`input ${errors[k] ? '!border-sale' : ''}`} value={f[k]} onChange={(e) => { setF({ ...f, [k]: e.target.value }); setErrors((prev) => ({ ...prev, [k]: '' })) }} aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `${k}-error` : undefined} />
        : <input id={k} className={`input ${errors[k] ? '!border-sale' : ''}`} value={f[k]} onChange={(e) => { setF({ ...f, [k]: e.target.value }); setErrors((prev) => ({ ...prev, [k]: '' })) }} aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `${k}-error` : undefined} />}
      {errors[k] && <p id={`${k}-error`} role="alert" className="mt-1 text-sm text-sale">{errors[k]}</p>}
    </div>
  )
  return (
    <div className="container-page max-w-2xl py-12">
      {contact.kicker && (
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-ink/45">{contact.kicker}</p>
      )}
      <h1 className="mb-2 text-4xl">{contact.heading}</h1>
      <p className="mb-8 text-ink/70">{contact.intro}</p>
      {sent && contact.success && <p role="status" className="mb-6 border border-ink/20 bg-cream-200 p-4">{contact.success}</p>}
      <form onSubmit={submit} noValidate className="space-y-4">
        {field('name', 'Name')}{field('email', 'Email')}{field('message', 'Message')}
        <button className="btn" type="submit">{contact.submitLabel}</button>
      </form>

      {sr && blocks.length > 0 && (
        <section id="shipping-returns" className="mt-16 scroll-mt-24 border-t border-ink/10 pt-8">
          <h2 className="text-2xl">{sr.heading}</h2>
          <div className="mt-4 space-y-3 text-sm leading-relaxed text-ink/75">
            {blocks.map((block, i) => (
              <p key={i}>
                {block?.title && <strong className="font-medium text-ink">{block.title}</strong>}{' '}
                {fillTemplate(block?.body, vars)}
              </p>
            ))}
          </div>
        </section>
      )}

      {(sizeGuide.heading || rows.length > 0) && (
        <section id="size-guide" className="mt-12 scroll-mt-24 border-t border-ink/10 pt-8">
          <h2 className="text-2xl">{sizeGuide.heading}</h2>
          {sizeGuide.intro && <p className="mt-2 text-sm text-ink/70">{sizeGuide.intro}</p>}
          {rows.length > 0 && (
            <div className="mt-4 overflow-x-auto rounded-lg border border-ink/10">
              <table className="w-full min-w-[420px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-ink/10 text-left text-xs uppercase tracking-wider text-ink/60">
                    <th className="py-3 pl-3 pr-4 font-semibold">Size</th>
                    <th className="py-3 pr-4 font-semibold">Bust</th>
                    <th className="py-3 pr-4 font-semibold">Waist</th>
                    <th className="py-3 pr-4 font-semibold">Hips</th>
                    <th className="py-3 pr-3 font-semibold">Fit notes</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={`${r.size}-${i}`} className="border-b border-ink/5 last:border-0">
                      <td className="py-3 pl-3 pr-4 font-medium">{r.size}</td>
                      <td className="py-3 pr-4">{r.bust}</td>
                      <td className="py-3 pr-4">{r.waist}</td>
                      <td className="py-3 pr-4">{r.hips}</td>
                      <td className="py-3 pr-3 text-ink/70">{r.fit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {sizeGuide.note && <p className="mt-3 text-xs text-ink/60">{sizeGuide.note}</p>}
        </section>
      )}
    </div>
  )
}

