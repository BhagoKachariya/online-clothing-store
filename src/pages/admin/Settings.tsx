import { ChangeEvent, DragEvent, useCallback, useEffect, useRef, useState } from 'react'
import { saveImage } from '../../lib/images'
import { Copy, Save, Upload } from 'lucide-react'
import { useTable } from '../../hooks/useTable'
import { db } from '../../lib/db'
import { Card, Field, PageHeader, btnOutline, btnPrimary, cx, focusById, useToast } from '../../components/Admin/ui'
import type { StoreSettings } from '../../types'

const PAYMENT_OPTIONS = ['UPI', 'Card', 'Net Banking', 'Cash on Delivery', 'Wallet']

const GATEWAY_METHODS = new Set(['Card', 'Net Banking'])

const ERROR_FIELD_ID: Record<string, string> = {
  storeName: 'st-name',
  supportEmail: 'st-email',
  freeShippingThreshold: 'st-freeship',
  shippingFee: 'st-shipfee',
  taxRate: 'st-tax',
  lowStockThreshold: 'st-low',
  paymentMethods: `st-pay-${PAYMENT_OPTIONS[0].toLowerCase().replace(/\s+/g, '-')}`,
  upiId: 'st-upi',
}

const payId = (m: string) => `st-pay-${m.toLowerCase().replace(/\s+/g, '-')}`

type TabId = 'store' | 'shipping' | 'payments' | 'social' | 'branding'

const TABS: { id: TabId; label: string }[] = [
  { id: 'store', label: 'Store details' },
  { id: 'shipping', label: 'Shipping & tax' },
  { id: 'payments', label: 'Payments' },
  { id: 'social', label: 'Social links' },
  { id: 'branding', label: 'Branding' },
]

export default function Settings() {
  const settings = useTable('settings')
  const { toast } = useToast()
  const [tab, setTab] = useState<TabId>('store')
  const [draft, setDraft] = useState<StoreSettings>(() => ({ ...settings, paymentMethods: [...settings.paymentMethods], socialLinks: { ...settings.socialLinks } }))
  useEffect(() => { setDraft({ ...settings, paymentMethods: [...settings.paymentMethods], socialLinks: { ...settings.socialLinks } }) }, [settings])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [qrBusy, setQrBusy] = useState(false)
  const qrInputRef = useRef<HTMLInputElement>(null)
  const [qrDrag, setQrDrag] = useState(false)
  const [logoBusy, setLogoBusy] = useState(false)
  const logoInputRef = useRef<HTMLInputElement>(null)

  const saved: StoreSettings = { ...settings, paymentMethods: [...settings.paymentMethods], socialLinks: { ...settings.socialLinks } }
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved)

  // Warn before navigating away with unsaved changes.
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!dirty) return
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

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

  const uploadQr = async (file: File) => {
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

  const onQrUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    await uploadQr(file)
  }

  const onQrDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setQrDrag(false)
    const file = e.dataTransfer.files?.[0]
    if (!file) return
    await uploadQr(file)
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

  const validate = (): Record<string, string> => {
    const er: Record<string, string> = {}
    if (!draft.storeName.trim()) er.storeName = 'Store name is required.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(draft.supportEmail.trim())) er.supportEmail = 'Enter a valid email address.'
    if (draft.freeShippingThreshold < 0) er.freeShippingThreshold = 'Cannot be negative.'
    if (draft.shippingFee < 0) er.shippingFee = 'Cannot be negative.'
    if (draft.taxRate < 0 || draft.taxRate > 100) er.taxRate = 'Enter a value between 0 and 100.'
    if (draft.lowStockThreshold < 0) er.lowStockThreshold = 'Cannot be negative.'
    if (!draft.paymentMethods.length) er.paymentMethods = 'Enable at least one payment method.'
    if (draft.upiId && !/^[a-zA-Z0-9.\-]{2,256}@[a-zA-Z]{2,}$/.test(draft.upiId.trim())) er.upiId = 'Enter a valid UPI ID (e.g. name@upi).'
    return er
  }

  const save = async () => {
    const er = validate()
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
      upiId: draft.upiId?.trim() ?? '',
      socialLinks: {
        instagram: draft.socialLinks?.instagram?.trim() || '',
        facebook: draft.socialLinks?.facebook?.trim() || '',
        youtube: draft.socialLinks?.youtube?.trim() || '',
      },
    }
    try {
      await db.settings.update(next)
      setDraft({ ...next, paymentMethods: [...next.paymentMethods], socialLinks: { ...next.socialLinks } })
      setErrors({})
      toast('Settings saved.')
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Save failed.', 'error')
    }
  }

  const discard = () => {
    setDraft({ ...settings, paymentMethods: [...settings.paymentMethods], socialLinks: { ...settings.socialLinks } })
    setErrors({})
    toast('Changes discarded.', 'info')
  }

  const copyUpi = async () => {
    if (!draft.upiId) return
    try {
      await navigator.clipboard.writeText(draft.upiId)
      toast('UPI ID copied.', 'success')
    } catch {
      toast('Copy failed.', 'error')
    }
  }

  const tabCls = (id: TabId) => cx(
    'flex items-center gap-2 px-3 py-2 text-sm font-semibold uppercase tracking-[0.12em] transition-colors rounded-none border-b-2',
    tab === id ? 'border-b-ink text-ink' : 'border-b-transparent text-ink/50 hover:text-ink hover:bg-ink/[0.02]',
  )

  const sampleAmount = `${draft.currency || '₹'}${draft.freeShippingThreshold}`

  return (
    <div className="min-h-screen bg-[#fbf9f5] text-ink">
      <PageHeader title="Settings" subtitle="Manage store details, shipping, tax, payments and branding.">
        <div role="tablist" className="flex flex-wrap gap-1 border-b border-b-ink/10 pb-6 sm:border-b-0 sm:pb-0">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={tabCls(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </PageHeader>

      <div className="px-5 sm:px-6 lg:px-8 pb-24">
        <div className="grid gap-6 lg:grid-cols-12">

          {tab === 'store' && (
            <Card className="lg:col-span-12 p-6 min-w-0">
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
                  <textarea id="st-address" rows={3} className="input" value={draft.address} onChange={(e) => set('address', e.target.value)} />
                </Field>
              </div>
            </Card>
          )}

          {tab === 'shipping' && (
            <Card className="lg:col-span-12 p-6 min-w-0">
              <h2 className="mb-4 font-serif text-xl font-normal">Shipping &amp; tax</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Field label="Free shipping threshold" htmlFor="st-freeship" error={errors.freeShippingThreshold} hint="Orders at or above this subtotal ship free.">
                  <div className="flex items-center gap-2">
                    <span className="shrink-0 text-ink/40">{draft.currency || '₹'}</span>
                    <input id="st-freeship" type="number" min={0} className="input flex-1" value={draft.freeShippingThreshold} onChange={(e) => set('freeShippingThreshold', Number(e.target.value) || 0)} />
                  </div>
                </Field>
                <Field label="Shipping fee" htmlFor="st-shipfee" error={errors.shippingFee} hint="Charged below the threshold.">
                  <div className="flex items-center gap-2">
                    <span className="shrink-0 text-ink/40">{draft.currency || '₹'}</span>
                    <input id="st-shipfee" type="number" min={0} className="input flex-1" value={draft.shippingFee} onChange={(e) => set('shippingFee', Number(e.target.value) || 0)} />
                  </div>
                </Field>
                <Field label="Tax rate" htmlFor="st-tax" error={errors.taxRate} hint="Applied to the subtotal after discounts.">
                  <div className="flex items-center gap-2">
                    <input id="st-tax" type="number" min={0} max={100} className="input w-[60px]" value={draft.taxRate} onChange={(e) => set('taxRate', Number(e.target.value) || 0)} />
                    <span className="text-ink/40">%</span>
                  </div>
                </Field>
                <Field label="Low-stock threshold" htmlFor="st-low" error={errors.lowStockThreshold} hint="Variants at or below this show as low stock.">
                  <input id="st-low" type="number" min={0} className="input" value={draft.lowStockThreshold} onChange={(e) => set('lowStockThreshold', Math.max(0, Math.floor(Number(e.target.value) || 0)))} />
                </Field>
              </div>
            </Card>
          )}

          {tab === 'payments' && (
            <>
              <div className="lg:col-span-7 space-y-6">
                <Card className="p-6 min-w-0">
                  <div className="flex items-center gap-2 mb-4">
                    <span className="font-serif text-xl font-normal">Payment methods</span>
                    <span className="ml-auto text-[10px] font-semibold uppercase tracking-[0.1em] text-ink/40">Shown at checkout</span>
                  </div>
                  <div className="space-y-2">
                    {PAYMENT_OPTIONS.map((m) => (
                      <label key={m} htmlFor={payId(m)} className="flex cursor-pointer items-center justify-between rounded-none border border-ink/15 px-3 py-2.5 text-sm transition-colors hover:border-ink/40 hover:bg-ink/[0.02] focus-within:ring-2 focus-within:ring-ink/10 motion-reduce:transition-none">
                        <div className="flex items-center gap-2 flex-1">
                          <input id={payId(m)} type="checkbox" className="h-4 w-4 cursor-pointer accent-ink shrink-0" checked={draft.paymentMethods.includes(m)} onChange={() => togglePayment(m)} aria-invalid={errors.paymentMethods ? true : undefined} />
                          <span>{m}</span>
                          {GATEWAY_METHODS.has(m) && <span className="text-[10px] font-semibold text-ink/40 bg-ink/[0.03] rounded-none px-2 py-0.5">Needs a payment gateway</span>}
                        </div>
                        <span className="sr-only">{draft.paymentMethods.includes(m) ? 'Enabled' : 'Disabled'}</span>
                      </label>
                    ))}
                  </div>
                  {errors.paymentMethods && <p className="mt-2 text-xs text-sale" role="alert">{errors.paymentMethods}</p>}
                </Card>

                <Card className="p-6 min-w-0">
                  <div className="flex items-center gap-2 mb-4">
                    <span className="font-serif text-xl font-normal">UPI details</span>
                    <span className="ml-auto text-[10px] font-semibold uppercase tracking-[0.1em] text-ink/40">Customer scan-to-pay</span>
                  </div>
                  <div className="space-y-4">
                    <Field label="UPI ID" htmlFor="st-upi" error={errors.upiId} hint="Customers pay to this address.">
                      <input id="st-upi" className="input" value={draft.upiId ?? ''} onChange={(e) => setDraft((d) => ({ ...d, upiId: e.target.value }))} placeholder="name@upi" />
                    </Field>
                    <Field label="QR code image" htmlFor="st-qr" hint="Drag an image here, or click to upload.">
                      <div
                        onDrop={onQrDrop}
                        onDragOver={(e) => { e.preventDefault(); setQrDrag(true) }}
                        onDragLeave={() => setQrDrag(false)}
                        className={cx(
                          'relative flex flex-col items-center justify-center rounded-none border border-ink/15 bg-white transition-colors hover:bg-ink/[0.02]',
                          qrDrag ? 'border-ink bg-ink/5' : 'border-ink/25 hover:border-ink',
                          'px-4 py-6 text-center',
                        )}
                      >
                        <Upload size={20} className="mb-2 shrink-0 text-ink/40" aria-hidden="true" />
                        <p className="text-sm text-ink/60">{qrBusy ? 'Uploading…' : qrDrag ? 'Drop to upload' : 'Upload QR image'}</p>
                        <p className="mt-0.5 text-xs text-ink/40">PNG or JPG, up to 5 MB</p>
                        <input ref={qrInputRef} type="file" accept="image/*" className="hidden" onChange={onQrUpload} />
                      </div>
                      {draft.qrImage && (
                        <div className="mt-3 flex items-center gap-3">
                          <div className="h-24 w-24 overflow-hidden rounded border border-ink/10 bg-cream-200 shrink-0">
                            <img src={draft.qrImage} alt="QR code" className="h-full w-full object-cover" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <input className="input text-sm" value={draft.qrImage} onChange={(e) => setDraft((d) => ({ ...d, qrImage: e.target.value }))} placeholder="QR image path/URL/id" readOnly />
                          </div>
                        </div>
                      )}
                    </Field>
                  </div>
                </Card>
              </div>

              <div className="lg:col-span-5">
                <Card className="p-6 min-w-0 h-full">
                  <div className="flex items-center gap-2 mb-4">
                    <span className="font-serif text-xl font-normal">What your customer sees</span>
                    <span className="ml-auto text-[10px] font-semibold uppercase tracking-[0.1em] text-ink/40">Checkout preview</span>
                  </div>
                  <div className="rounded-xl border border-ink/15 bg-white p-5 shadow-sm">
                    <p className="mb-4 text-xs font-semibold uppercase tracking-[0.1em] text-ink/40">Scan to pay · UPI</p>
                    <div className="flex flex-col items-center gap-3">
                      {draft.qrImage ? (
                        <div className="h-32 w-32 overflow-hidden rounded-lg border border-ink/10 bg-white shadow-sm">
                          <img src={draft.qrImage} alt="QR code" className="h-full w-full object-contain p-2" />
                        </div>
                      ) : (
                        <div className="h-32 w-32 rounded-lg border-2 border-dashed border-ink/20 bg-ink/[0.02] flex items-center justify-center">
                          <Upload size={24} className="text-ink/20" aria-hidden="true" />
                        </div>
                      )}
                      <div className="text-center">
                        <p className="font-serif text-lg font-medium">{draft.upiId || 'UPI ID not set'}</p>
                        <p className="mt-1 text-xs text-ink/50">Sample pay {sampleAmount}</p>
                      </div>
                      <button type="button" onClick={copyUpi} disabled={!draft.upiId} className={cx(
                        'inline-flex items-center gap-1.5 rounded-none border border-ink px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] transition hover:bg-ink hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none',
                        !draft.upiId && 'opacity-40 cursor-not-allowed',
                      )}>
                        <Copy size={13} aria-hidden="true" /> Copy UPI ID
                      </button>
                    </div>
                  </div>
                </Card>
              </div>
            </>
          )}

          {tab === 'social' && (
            <Card className="lg:col-span-12 p-6 min-w-0">
              <h2 className="mb-4 font-serif text-xl font-normal">Social links</h2>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Instagram URL" htmlFor="st-ig">
                  <input id="st-ig" className="input" value={draft.socialLinks?.instagram ?? ''} onChange={(e) => set('socialLinks', { ...draft.socialLinks, instagram: e.target.value })} placeholder="https://instagram.com/..." />
                </Field>
                <Field label="Facebook URL" htmlFor="st-fb">
                  <input id="st-fb" className="input" value={draft.socialLinks?.facebook ?? ''} onChange={(e) => set('socialLinks', { ...draft.socialLinks, facebook: e.target.value })} placeholder="https://facebook.com/..." />
                </Field>
                <Field label="YouTube URL" htmlFor="st-yt">
                  <input id="st-yt" className="input" value={draft.socialLinks?.youtube ?? ''} onChange={(e) => set('socialLinks', { ...draft.socialLinks, youtube: e.target.value })} placeholder="https://youtube.com/..." />
                </Field>
              </div>
            </Card>
          )}

          {tab === 'branding' && (
            <Card className="lg:col-span-12 p-6 min-w-0">
              <h2 className="mb-4 font-serif text-xl font-normal">Branding</h2>
              <p className="mb-6 text-sm text-ink/50">Replace the default Aurelia logo across the store, admin and loading screens.</p>
              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <div className="h-40 w-auto overflow-hidden rounded-xl border-2 border-ink/20 bg-white shadow-sm">
                    <img src={draft.logo || '/images/logo/aurelia-logo.png'} alt={settings.storeName} className="h-full w-auto object-contain" />
                  </div>
                  <p className="mt-3 text-xs text-ink/45">Transparent PNG/WebP recommended.</p>
                </div>
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={onLogoUpload} />
                    <button type="button" onClick={() => logoInputRef.current?.click()} disabled={logoBusy} className={cx(
                      'inline-flex items-center gap-1.5 rounded-none border border-ink px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] transition hover:bg-ink hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none',
                      logoBusy && 'opacity-60 cursor-not-allowed',
                    )}>
                      {logoBusy ? 'Uploading…' : <><Upload size={13} aria-hidden="true" /> Upload logo</>}
                    </button>
                    <input className="input min-w-[260px] flex-1" value={draft.logo ?? ''} placeholder="Logo path/URL/id" onChange={(e) => setDraft((d) => ({ ...d, logo: e.target.value }))} />
                  </div>
                </div>
              </div>
            </Card>
          )}

        </div>
      </div>

      {dirty && (
        <div className="fixed inset-x-0 bottom-0 z-[50] border-t border-ink/10 bg-[#fbf9f5] px-5 sm:px-6 lg:px-8 pt-3 pb-4">
          <div className="max-w-[1300px] mx-auto flex flex-wrap items-center justify-between gap-3 sm:justify-end sm:flex-nowrap">
            <span className={cx('text-xs', dirty ? 'text-amber-800' : 'text-ink/45')} aria-live="polite">Unsaved changes</span>
            <button type="button" onClick={discard} className={btnOutline}>Discard</button>
            <button type="button" onClick={save} className={btnPrimary}><Save size={14} aria-hidden="true" /> Save changes</button>
          </div>
        </div>
      )}
    </div>
  )
}
