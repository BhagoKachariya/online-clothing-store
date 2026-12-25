import { ChangeEvent, useEffect, useRef, useState } from 'react'
import { saveImage } from '../../lib/images'
import Visual from '../../components/Visual'
import { RotateCcw, Save } from 'lucide-react'
import { useTable } from '../../hooks/useTable'
import { db } from '../../lib/db'
import { Card, Confirm, Field, PageHeader, btnDanger, btnOutline, btnPrimary, cx, focusById, useToast } from '../../components/Admin/ui'
import type { StoreSettings } from '../../types'

const PAYMENT_OPTIONS = ['UPI', 'Card', 'Net Banking', 'Cash on Delivery', 'Wallet']

const ERROR_FIELD_ID: Record<string, string> = {
  storeName: 'st-name',
  supportEmail: 'st-email',
  freeShippingThreshold: 'st-freeship',
  shippingFee: 'st-shipfee',
  taxRate: 'st-tax',
  lowStockThreshold: 'st-low',
  paymentMethods: `st-pay-${PAYMENT_OPTIONS[0].toLowerCase().replace(/\s+/g, '-')}`,
}

const payId = (m: string) => `st-pay-${m.toLowerCase().replace(/\s+/g, '-')}`

export default function Settings() {
  const settings = useTable('settings')
  const { toast } = useToast()
  const [draft, setDraft] = useState<StoreSettings>(() => ({ ...settings, paymentMethods: [...settings.paymentMethods], socialLinks: { ...settings.socialLinks } }))
  useEffect(() => { setDraft({ ...settings, paymentMethods: [...settings.paymentMethods], socialLinks: { ...settings.socialLinks } }) }, [settings])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [qrBusy, setQrBusy] = useState(false)
  const qrInputRef = useRef<HTMLInputElement>(null)
  const [logoBusy, setLogoBusy] = useState(false)
  const logoInputRef = useRef<HTMLInputElement>(null)

  const saved: StoreSettings = { ...settings, paymentMethods: [...settings.paymentMethods], socialLinks: { ...settings.socialLinks } }
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved)

  const clearError = (key: string) => setErrors((e) => {
    if (!(key in e)) return e
    const next = { ...e }
    delete next[key]
    return next
  })

  const set = <K extends keyof StoreSettings>(k: K, v: StoreSettings[K]) => {
    setDraft((d) => ({ ...d, [k]: v }))
    clearError(k as string)
  }

  const togglePayment = (m: string) => {
    setDraft((d) => ({
      ...d,
      paymentMethods: d.paymentMethods.includes(m) ? d.paymentMethods.filter((x) => x !== m) : [...d.paymentMethods, m],
    }))
    clearError('paymentMethods')
  }

  const onQrUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setQrBusy(true)
    try {
      const url = await saveImage(file)
      setDraft((d) => ({ ...d, qrImage: url }))
      toast('QR uploaded.', 'success')
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Upload failed.', 'error')
    } finally {
      setQrBusy(false)
      if (qrInputRef.current) qrInputRef.current.value = ''
    }
  }

  const onLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setLogoBusy(true)
    try {
      const url = await saveImage(file)
      setDraft((d) => ({ ...d, logo: url }))
      toast('Logo uploaded.', 'success')
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Upload failed.', 'error')
    } finally {
      setLogoBusy(false)
      if (logoInputRef.current) logoInputRef.current.value = ''
    }
  }

  const save = async () => {
    const er: Record<string, string> = {}
    if (!draft.storeName.trim()) er.storeName = 'Store name is required.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(draft.supportEmail.trim())) er.supportEmail = 'Enter a valid email address.'
    if (draft.freeShippingThreshold < 0) er.freeShippingThreshold = 'Cannot be negative.'
    if (draft.shippingFee < 0) er.shippingFee = 'Cannot be negative.'
    if (draft.taxRate < 0 || draft.taxRate > 100) er.taxRate = 'Enter a value between 0 and 100.'
    if (draft.lowStockThreshold < 0) er.lowStockThreshold = 'Cannot be negative.'
    if (!draft.paymentMethods.length) er.paymentMethods = 'Enable at least one payment method.'
    setErrors(er)
    const first = Object.keys(er)[0]
    if (first) {
      focusById(ERROR_FIELD_ID[first] ?? 'st-name')
      toast('Please fix the highlighted fields.', 'error')
      return
    }
    const next: StoreSettings = {
      ...draft,
      storeName: draft.storeName.trim(),
      tagline: draft.tagline.trim(),
      supportEmail: draft.supportEmail.trim(),
      socialLinks: {
        instagram: draft.socialLinks?.instagram?.trim() || '',
        facebook: draft.socialLinks?.facebook?.trim() || '',
        youtube: draft.socialLinks?.youtube?.trim() || '',
      },
    }
    await db.settings.update(next)
    setDraft({ ...next, paymentMethods: [...next.paymentMethods], socialLinks: { ...next.socialLinks } })
    toast('Settings saved.')
  }

  const discard = () => {
    setDraft({ ...settings, paymentMethods: [...settings.paymentMethods], socialLinks: { ...settings.socialLinks } })
    setErrors({})
    toast('Changes discarded.', 'info')
  }

  return (
    <div>
      <PageHeader title="Settings" subtitle="Store details, shipping, tax and checkout options.">
        <button type="button" onClick={discard} disabled={!dirty} className={btnOutline}>
          <RotateCcw size={13} aria-hidden="true" /> Discard
        </button>
        <button type="button" onClick={save} className={btnPrimary}><Save size={14} aria-hidden="true" /> Save settings</button>
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="min-w-0 p-5">
          <h2 className="mb-4 font-serif text-xl font-normal">Store details</h2>
          <div className="space-y-4">
            <Field label="Store name" htmlFor="st-name" error={errors.storeName}>
              <input id="st-name" className="input" value={draft.storeName} onChange={(e) => set('storeName', e.target.value)} />
            </Field>
            <Field label="Store tagline" htmlFor="st-tagline">
              <input id="st-tagline" className="input" value={draft.tagline ?? ''} onChange={(e) => set('tagline', e.target.value)} />
            </Field>
            <Field label="Currency symbol" htmlFor="st-currency">
              <input id="st-currency" className="input" value={draft.currency} onChange={(e) => set('currency', e.target.value)} />
            </Field>
            <Field label="Support email" htmlFor="st-email" error={errors.supportEmail}>
              <input id="st-email" type="email" className="input" value={draft.supportEmail} onChange={(e) => set('supportEmail', e.target.value)} />
            </Field>
            <Field label="Support phone" htmlFor="st-phone">
              <input id="st-phone" className="input" value={draft.supportPhone} onChange={(e) => set('supportPhone', e.target.value)} />
            </Field>
            <Field label="Store address" htmlFor="st-address">
              <textarea id="st-address" rows={2} className="input" value={draft.address} onChange={(e) => set('address', e.target.value)} />
            </Field>
          </div>
        </Card>

        <div className="min-w-0 space-y-4">
          <Card className="p-5">
            <h2 className="mb-4 font-serif text-xl font-normal">Shipping &amp; tax</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Free shipping threshold (₹)" htmlFor="st-freeship" error={errors.freeShippingThreshold} hint="Orders at or above this subtotal ship free.">
                <input id="st-freeship" type="number" min={0} className="input" value={draft.freeShippingThreshold} onChange={(e) => set('freeShippingThreshold', Number(e.target.value) || 0)} />
              </Field>
              <Field label="Shipping fee (₹)" htmlFor="st-shipfee" error={errors.shippingFee} hint="Charged below the threshold.">
                <input id="st-shipfee" type="number" min={0} className="input" value={draft.shippingFee} onChange={(e) => set('shippingFee', Number(e.target.value) || 0)} />
              </Field>
              <Field label="Tax rate (%)" htmlFor="st-tax" error={errors.taxRate} hint="Applied to the subtotal after discounts.">
                <input id="st-tax" type="number" min={0} max={100} className="input" value={draft.taxRate} onChange={(e) => set('taxRate', Number(e.target.value) || 0)} />
              </Field>
              <Field label="Low-stock threshold" htmlFor="st-low" error={errors.lowStockThreshold} hint="Variants at or below this show as low stock.">
                <input id="st-low" type="number" min={0} className="input" value={draft.lowStockThreshold} onChange={(e) => set('lowStockThreshold', Math.max(0, Math.floor(Number(e.target.value) || 0)))} />
              </Field>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="mb-4 font-serif text-xl font-normal">Social links</h2>
            <div className="space-y-4">
              <Field label="Instagram URL" htmlFor="st-ig">
                <input id="st-ig" className="input" value={draft.socialLinks?.instagram ?? ''} onChange={(e) => set('socialLinks', { ...draft.socialLinks, instagram: e.target.value })} />
              </Field>
              <Field label="Facebook URL" htmlFor="st-fb">
                <input id="st-fb" className="input" value={draft.socialLinks?.facebook ?? ''} onChange={(e) => set('socialLinks', { ...draft.socialLinks, facebook: e.target.value })} />
              </Field>
              <Field label="YouTube URL" htmlFor="st-yt">
                <input id="st-yt" className="input" value={draft.socialLinks?.youtube ?? ''} onChange={(e) => set('socialLinks', { ...draft.socialLinks, youtube: e.target.value })} />
              </Field>
            </div>
          </Card>

          <Card className="p-5">
            <fieldset aria-describedby={errors.paymentMethods ? 'st-pay-error' : undefined}>
              <legend className="mb-1 font-serif text-xl font-normal">Payment methods</legend>
              <p className="mb-3 text-xs text-ink/50">Shown as options at checkout. No real payment is processed in this demo.</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {PAYMENT_OPTIONS.map((m) => (
                  <label key={m} htmlFor={payId(m)} className="flex cursor-pointer items-center gap-2 rounded-none border border-ink/15 px-3 py-2.5 text-sm transition-colors hover:border-ink/40 hover:bg-ink/[0.02] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink motion-reduce:transition-none">
                    <input id={payId(m)} type="checkbox" className="h-4 w-4 cursor-pointer accent-ink" checked={draft.paymentMethods.includes(m)} onChange={() => togglePayment(m)} aria-invalid={errors.paymentMethods ? true : undefined} />
                    {m}
                  </label>
                ))}
              </div>
              {errors.paymentMethods && <p id="st-pay-error" className="mt-2 text-xs text-sale" role="alert">{errors.paymentMethods}</p>}
            </fieldset>
          </Card>

          <Card className="p-5">
            <h2 className="mb-1 font-serif text-xl font-normal">Payment details</h2>
            <p className="mb-4 text-xs text-ink/50">Shown to customers when they choose UPI or scan to pay.</p>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="UPI ID" htmlFor="st-upi">
                <input id="st-upi" className="input" value={draft.upiId ?? ''} onChange={(e) => setDraft((d) => ({ ...d, upiId: e.target.value }))} placeholder="yourname@upi" />
              </Field>
              <Field label="QR code" htmlFor="st-qr">
                <div className="space-y-3">
                  {draft.qrImage && (
                    <div className="h-32 w-32 overflow-hidden rounded border border-ink/10 bg-cream-200">
                      <Visual id={draft.qrImage} className="h-full w-full" iconSize={40} />
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <input ref={qrInputRef} type="file" accept="image/*" className="hidden" onChange={onQrUpload} />
                    <button type="button" onClick={() => qrInputRef.current?.click()} disabled={qrBusy} className="btn-outline inline-flex items-center gap-1.5 !px-3 !py-1.5 text-xs">
                      {qrBusy ? 'Uploading…' : 'Upload QR'}
                    </button>
                    <input className="input min-w-[220px] flex-1" value={draft.qrImage ?? ''} placeholder="QR image path/URL/id" onChange={(e) => setDraft((d) => ({ ...d, qrImage: e.target.value }))} />
                  </div>
                </div>
              </Field>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="mb-1 font-serif text-xl font-normal">Site logo</h2>
            <p className="mb-4 text-xs text-ink/50">Replaces the default Aurelia logo across the store, admin and loading screens.</p>
            <div className="flex flex-wrap items-start gap-4">
              <div className="h-32 w-auto overflow-hidden rounded-xl border-2 border-ink/20 bg-white shadow-sm"><img src={draft.logo || '/images/logo/aurelia-logo.png'} alt={settings.storeName} className="h-full w-auto object-contain" /></div>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={onLogoUpload} />
                  <button type="button" onClick={() => logoInputRef.current?.click()} disabled={logoBusy} className="btn-outline inline-flex items-center gap-1.5 !px-3 !py-1.5 text-xs">
                    {logoBusy ? 'Uploading…' : 'Upload logo'}
                  </button>
                  <input className="input min-w-[240px] flex-1" value={draft.logo ?? ''} placeholder="Logo path/URL/id" onChange={(e) => setDraft((d) => ({ ...d, logo: e.target.value }))} />
                </div>
                <p className="text-xs text-ink/45">Transparent PNG/WebP recommended.</p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
        <span className={cx('text-xs', dirty ? 'text-amber-700' : 'text-ink/45')} aria-live="polite">{dirty ? 'Unsaved changes' : 'All changes saved'}</span>
        <button type="button" onClick={save} className={btnPrimary}><Save size={14} aria-hidden="true" /> Save settings</button>
      </div>

    </div>
  )
}
