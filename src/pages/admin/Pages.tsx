import { ChangeEvent, useEffect, useRef, useState } from 'react'
import { Plus, RotateCcw, Save, Trash2 } from 'lucide-react'
import { api } from '../../lib/api'
import Visual from '../../components/Visual'
import { saveImage } from '../../lib/images'
import { Card, Field, PageHeader, btnOutline, btnPrimary, iconBtnDanger, useToast } from '../../components/Admin/ui'

type Draft = Record<string, any>

const SECTIONS = ['about', 'contact', 'policies', 'sizeGuide', 'site', 'collectionsPage'] as const

const SITE_FIELDS: { path: string; label: string; multiline?: boolean; rows?: number }[] = [
  { path: 'headerTagline', label: 'Header tagline' },
  { path: 'atelierNote', label: 'Mobile menu atelier note', multiline: true, rows: 2 },
  { path: 'searchPlaceholder', label: 'Search placeholder' },
  { path: 'searchHints', label: 'Search suggestions' },
  { path: 'searchEscHint', label: 'Search escape hint' },
  { path: 'mobileExploreLabel', label: 'Mobile menu "Explore" label' },
  { path: 'mobileAtelierLabel', label: 'Mobile menu atelier label' },
  { path: 'nav.home', label: 'Nav label: Home' },
  { path: 'nav.collections', label: 'Nav label: Collections' },
  { path: 'nav.about', label: 'Nav label: About' },
  { path: 'nav.contact', label: 'Nav label: Contact' },
  { path: 'nav.wishlist', label: 'Nav label: Wishlist' },
  { path: 'nav.cart', label: 'Nav label: Cart' },
  { path: 'nav.account', label: 'Nav label: My account' },
  { path: 'nav.signIn', label: 'Nav label: Sign in' },
  { path: 'footerAbout', label: 'Footer about text', multiline: true, rows: 2 },
  { path: 'footerQuickHeading', label: 'Footer quick links heading' },
  { path: 'footerSupportHeading', label: 'Footer support heading' },
  { path: 'footerContactHeading', label: 'Footer contact heading' },
  { path: 'footerLinks.allCollections', label: 'Footer link: All collections' },
  { path: 'footerLinks.search', label: 'Footer link: Search' },
  { path: 'footerLinks.wishlist', label: 'Footer link: Wishlist' },
  { path: 'footerLinks.about', label: 'Footer link: About us' },
  { path: 'footerLinks.contact', label: 'Footer link: Contact us' },
  { path: 'footerLinks.cart', label: 'Footer link: Your cart' },
  { path: 'footerLinks.shippingReturns', label: 'Footer link: Shipping & returns' },
  { path: 'footerLinks.sizeGuide', label: 'Footer link: Size guide' },
  { path: 'footerPayments', label: 'Footer payment line' },
  { path: 'footerCopyright', label: 'Footer copyright suffix' },
  { path: 'orderThanks', label: 'Order confirmation heading' },
  { path: 'orderDemoNote', label: 'Order confirmation note', multiline: true, rows: 2 },
  { path: 'orderNotFoundTitle', label: 'Order not found heading' },
  { path: 'orderNotFoundText', label: 'Order not found text' },
  { path: 'checkoutDemoNote', label: 'Checkout payment note', multiline: true, rows: 2 },
  { path: 'secureCheckoutNote', label: 'Checkout secure note' },
  { path: 'loginNote', label: 'Login page note', multiline: true, rows: 2 },
  { path: 'defaultState', label: 'Default checkout state' },
  { path: 'searchEmpty', label: 'Search empty message' },
]

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T
}

function getPath(obj: any, path: string): any {
  return path.split('.').reduce((cur, key) => (cur == null ? undefined : cur[key]), obj)
}

function setPathIn(obj: any, path: string, value: any) {
  const keys = path.split('.')
  let cur = obj
  for (let i = 0; i < keys.length - 1; i++) {
    if (cur[keys[i]] == null || typeof cur[keys[i]] !== 'object') cur[keys[i]] = {}
    cur = cur[keys[i]]
  }
  cur[keys[keys.length - 1]] = value
}

export default function PagesAdmin() {
  const { toast } = useToast()
  const [draft, setDraft] = useState<Draft>({})
  const [saved, setSaved] = useState<Draft>({})
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [imageBusy, setImageBusy] = useState(false)
  const imageInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let active = true
    Promise.all([
      api.home.about(),
      api.home.contact(),
      api.home.policies(),
      api.home.sizeGuide(),
      api.home.site(),
      api.home.collectionsPage(),
    ])
      .then(([about, contact, policies, sizeGuide, site, collectionsPage]) => {
        if (!active) return
        const next = clone({ about, contact, policies, sizeGuide, site, collectionsPage })
        setDraft(next)
        setSaved(clone(next))
      })
      .catch((err) => {
        if (active) toast(err instanceof Error ? err.message : 'Could not load page content.', 'error')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const dirty = JSON.stringify(draft) !== JSON.stringify(saved)

  const update = (section: string, path: string, value: any) => {
    setDraft((d) => {
      const next = clone(d)
      if (!next[section]) next[section] = {}
      setPathIn(next[section], path, value)
      return next
    })
  }

  const onAboutImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImageBusy(true)
    try {
      const url = await saveImage(file)
      update('about', 'image', url)
      toast('Image uploaded.', 'success')
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Upload failed.', 'error')
    } finally {
      setImageBusy(false)
      if (imageInputRef.current) imageInputRef.current.value = ''
    }
  }

  const reset = () => {
    setDraft(clone(saved))
    toast('Changes discarded.', 'info')
  }

  const save = async () => {
    const payload: Draft = {}
    for (const section of SECTIONS) {
      if (JSON.stringify(draft[section]) !== JSON.stringify(saved[section])) payload[section] = draft[section]
    }
    if (!Object.keys(payload).length) return
    setBusy(true)
    try {
      await api.home.saveContent(payload)
      setSaved(clone(draft))
      toast('Store page content saved.')
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not save page content.', 'error')
    } finally {
      setBusy(false)
    }
  }

  const textField = (
    section: string,
    path: string,
    label: string,
    opts: { multiline?: boolean; rows?: number; hint?: string; placeholder?: string } = {},
  ) => {
    const id = `pg-${section}-${path.replace(/\./g, '-')}`
    const value = getPath(draft[section], path) ?? ''
    const common = {
      id,
      className: 'input',
      value,
      placeholder: opts.placeholder,
      onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => update(section, path, e.target.value),
    }
    return (
      <Field key={id} label={label} htmlFor={id} hint={opts.hint}>
        {opts.multiline
          ? <textarea {...common} rows={opts.rows ?? 3} />
          : <input {...common} />}
      </Field>
    )
  }

  const sizeRows: any[] = Array.isArray(draft.sizeGuide?.rows) ? draft.sizeGuide.rows : []
  const updateRow = (i: number, key: string, value: string) => {
    const rows = sizeRows.map((r, idx) => (idx === i ? { ...r, [key]: value } : r))
    update('sizeGuide', 'rows', rows)
  }
  const addRow = () => update('sizeGuide', 'rows', [...sizeRows, { size: '', bust: '', waist: '', hips: '', fit: '' }])
  const removeRow = (i: number) => update('sizeGuide', 'rows', sizeRows.filter((_, idx) => idx !== i))

  const checkoutStates: string[] = Array.isArray(draft.site?.checkoutStates) ? draft.site.checkoutStates : []
  const swatches: [string, string][] = Object.entries(draft.site?.swatches ?? {})
  const setSwatch = (idx: number, key: string, value: string) => {
    const next = swatches.map(([k, v], i) => (i === idx ? [key, value] : [k, v]))
    update('site', 'swatches', Object.fromEntries(next))
  }
  const addSwatch = () => {
    let key = 'New colour'
    let n = 2
    while (key in (draft.site?.swatches ?? {})) key = `New colour ${n++}`
    update('site', 'swatches', { ...(draft.site?.swatches ?? {}), [key]: '#cccccc' })
  }
  const removeSwatch = (idx: number) => {
    update('site', 'swatches', Object.fromEntries(swatches.filter((_, i) => i !== idx)))
  }

  if (loading) {
    return <div className="py-16 text-center text-sm text-ink/60">Loading page content…</div>
  }

  return (
    <div>
      <PageHeader title="Pages & site text" subtitle="Edit storefront copy for about, contact, policies, size guide, collections and shared site text.">
        <button type="button" onClick={reset} disabled={!dirty || busy} className={btnOutline}>
          <RotateCcw size={13} aria-hidden="true" /> Discard
        </button>
        <button type="button" onClick={save} disabled={!dirty || busy} className={btnPrimary}>
          <Save size={14} aria-hidden="true" /> Save changes
        </button>
      </PageHeader>

      <p className="mb-4 text-xs text-ink/50">
        {"Shipping policy text supports tokens: {freeShipping}, {shippingFee}, {taxRate}, {currency}. Product care text supports {category} and {fabric}."}
      </p>

      <div className="space-y-5">
        <Card className="p-5">
          <h2 className="mb-1 font-serif text-xl font-normal">About page</h2>
          <p className="mb-4 text-xs text-ink/50">Hero and story copy on the about page.</p>
          <div className="grid gap-4 md:grid-cols-2">
            {textField('about', 'kicker', 'Kicker')}
            {textField('about', 'heading', 'Heading')}
            <Field label="Image" htmlFor="pg-about-image" hint="Upload an image or enter a path/URL/artwork id.">
              <div className="space-y-3">
                <div className="h-40 w-40 overflow-hidden rounded border border-ink/10 bg-cream-200">
                  <Visual id={String(getPath(draft.about, 'image') ?? '')} className="h-full w-full" iconSize={48} />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={onAboutImage}
                  />
                  <button type="button" onClick={() => imageInputRef.current?.click()} disabled={imageBusy} className="btn-outline inline-flex items-center gap-1.5 !px-3 !py-1.5 text-xs">
                    {imageBusy ? 'Uploading…' : 'Upload image'}
                  </button>
                  <input
                    id="pg-about-image"
                    className="input min-w-[220px] flex-1"
                    value={getPath(draft.about, 'image') ?? ''}
                    placeholder="Image path/URL or artwork id"
                    onChange={(e) => update('about', 'image', e.target.value)}
                  />
                </div>
              </div>
            </Field>
            {textField('about', 'ctaLabel', 'Button label')}
            {textField('about', 'ctaTo', 'Button link')}
            <div className="md:col-span-2">
              <Field label="Story paragraphs" htmlFor="pg-about-body" hint="One paragraph per line.">
                <textarea
                  id="pg-about-body"
                  rows={4}
                  className="input"
                  value={Array.isArray(draft.about?.body) ? draft.about.body.join('\n') : (draft.about?.body ?? '')}
                  onChange={(e) => update('about', 'body', e.target.value.split('\n'))}
                />
              </Field>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="mb-1 font-serif text-xl font-normal">Contact page</h2>
          <p className="mb-4 text-xs text-ink/50">Intro and form feedback on the contact page.</p>
          <div className="grid gap-4 md:grid-cols-2">
            {textField('contact', 'kicker', 'Kicker')}
            {textField('contact', 'heading', 'Heading')}
            {textField('contact', 'intro', 'Intro', { multiline: true, rows: 2 })}
            {textField('contact', 'success', 'Success message', { multiline: true, rows: 2 })}
            {textField('contact', 'submitLabel', 'Submit button label')}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="mb-1 font-serif text-xl font-normal">Policies</h2>
          <p className="mb-4 text-xs text-ink/50">Shipping, returns and exchange blocks shown on the contact page and product page.</p>
          <div className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              {textField('policies', 'shippingReturns.heading', 'Shipping & returns heading')}
              {textField('policies', 'shippingReturns.shipping.title', 'Shipping block title')}
              <div className="md:col-span-2">{textField('policies', 'shippingReturns.shipping.body', 'Shipping block body', { multiline: true, rows: 3 })}</div>
              {textField('policies', 'shippingReturns.returns.title', 'Returns block title')}
              <div className="md:col-span-2">{textField('policies', 'shippingReturns.returns.body', 'Returns block body', { multiline: true, rows: 3 })}</div>
              {textField('policies', 'shippingReturns.exchanges.title', 'Exchanges block title')}
              <div className="md:col-span-2">{textField('policies', 'shippingReturns.exchanges.body', 'Exchanges block body', { multiline: true, rows: 3 })}</div>
            </div>
            <div className="grid gap-4 border-t border-ink/10 pt-5 md:grid-cols-2">
              {textField('policies', 'product.careTitle', 'Product accordion: care title')}
              <div className="md:col-span-2">{textField('policies', 'product.care', 'Product accordion: care text', { multiline: true, rows: 2 })}</div>
              {textField('policies', 'product.shippingTitle', 'Product accordion: shipping title')}
              <div className="md:col-span-2">{textField('policies', 'product.shipping', 'Product accordion: shipping text', { multiline: true, rows: 2 })}</div>
              {textField('policies', 'product.returnsTitle', 'Product accordion: returns title')}
              <div className="md:col-span-2">{textField('policies', 'product.returns', 'Product accordion: returns text', { multiline: true, rows: 2 })}</div>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-xl font-normal">Size guide</h2>
              <p className="text-xs text-ink/50">Used in the size guide modal and the contact page.</p>
            </div>
            <button type="button" onClick={addRow} className={btnOutline}><Plus size={13} aria-hidden="true" /> Add size row</button>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {textField('sizeGuide', 'heading', 'Heading')}
            <div className="md:col-span-2">{textField('sizeGuide', 'intro', 'Intro', { multiline: true, rows: 2 })}</div>
            <div className="md:col-span-2">{textField('sizeGuide', 'note', 'Footer note', { multiline: true, rows: 2 })}</div>
          </div>
          {sizeRows.length > 0 && (
            <div className="mt-4 overflow-x-auto rounded-lg border border-ink/10">
              <table className="w-full min-w-[640px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-ink/10 text-left text-[10px] uppercase tracking-wider text-ink/50">
                    <th className="p-2 font-semibold">Size</th>
                    <th className="p-2 font-semibold">Bust</th>
                    <th className="p-2 font-semibold">Waist</th>
                    <th className="p-2 font-semibold">Hips</th>
                    <th className="p-2 font-semibold">Fit notes</th>
                    <th className="p-2" />
                  </tr>
                </thead>
                <tbody>
                  {sizeRows.map((r, i) => (
                    <tr key={i} className="border-b border-ink/5 last:border-0">
                      {(['size', 'bust', 'waist', 'hips', 'fit'] as const).map((key) => (
                        <td key={key} className="p-2">
                          <input
                            aria-label={`Size row ${i + 1} ${key}`}
                            className="input !py-1.5 text-sm"
                            value={r[key] ?? ''}
                            onChange={(e) => updateRow(i, key, e.target.value)}
                          />
                        </td>
                      ))}
                      <td className="p-2 text-right">
                        <button type="button" onClick={() => removeRow(i)} aria-label={`Remove size row ${i + 1}`} title="Remove row" className={iconBtnDanger}>
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="mb-1 font-serif text-xl font-normal">Collections page</h2>
          <p className="mb-4 text-xs text-ink/50">Header, summary and empty states for the collections pages.</p>
          <div className="grid gap-4 md:grid-cols-2">
            {textField('collectionsPage', 'kicker', 'Kicker')}
            {textField('collectionsPage', 'heading', 'Heading')}
            <div className="md:col-span-2">{textField('collectionsPage', 'summary', 'Count summary (shown after the collection count)', { multiline: true, rows: 2 })}</div>
            {textField('collectionsPage', 'emptyTitle', 'Empty title')}
            {textField('collectionsPage', 'emptyText', 'Empty text')}
            {textField('collectionsPage', 'backHome', 'Empty state button label')}
            {textField('collectionsPage', 'collectionEmpty', 'Empty collection text')}
            {textField('collectionsPage', 'notFoundTitle', 'Collection not found title')}
            {textField('collectionsPage', 'browseLabel', 'Collection not found button label')}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="mb-1 font-serif text-xl font-normal">Site text, navigation & footer</h2>
          <p className="mb-4 text-xs text-ink/50">Shared labels and notices used across the header, footer, search, checkout, login and order pages.</p>
          <div className="grid gap-4 md:grid-cols-2">
            {SITE_FIELDS.map((f) => textField('site', f.path, f.label, { multiline: f.multiline, rows: f.rows }))}
            <div className="md:col-span-2">
              <Field label="Checkout states" htmlFor="pg-site-states" hint="One state per line. Shown in the checkout address dropdown.">
                <textarea
                  id="pg-site-states"
                  rows={5}
                  className="input"
                  value={checkoutStates.join('\n')}
                  onChange={(e) => update('site', 'checkoutStates', e.target.value.split('\n').map((s) => s.trim()).filter(Boolean))}
                />
              </Field>
            </div>
          </div>

          <div className="mt-5 border-t border-ink/10 pt-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-serif text-lg font-normal">Colour swatches</h3>
                <p className="text-xs text-ink/50">Hex values used for product colour dots. Unknown colours use an automatic fallback.</p>
              </div>
              <button type="button" onClick={addSwatch} className={btnOutline}><Plus size={13} aria-hidden="true" /> Add swatch</button>
            </div>
            {swatches.length > 0 && (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {swatches.map(([name, hex], i) => (
                  <div key={i} className="flex items-center gap-2 rounded border border-ink/10 p-2">
                    <span aria-hidden="true" className="h-7 w-7 shrink-0 rounded-full border border-ink/15" style={{ background: hex }} />
                    <input aria-label={`Swatch ${i + 1} name`} className="input min-w-0 flex-1 !py-1.5 text-sm" value={name} onChange={(e) => setSwatch(i, e.target.value, hex)} />
                    <input aria-label={`Swatch ${i + 1} hex`} className="input w-24 !py-1.5 text-sm" value={hex} onChange={(e) => setSwatch(i, name, e.target.value)} />
                    <button type="button" onClick={() => removeSwatch(i)} aria-label={`Remove swatch ${name}`} title="Remove swatch" className={iconBtnDanger}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
        <span className={`text-xs ${dirty ? 'text-amber-700' : 'text-ink/45'}`} aria-live="polite">{dirty ? 'Unsaved changes' : 'All changes saved'}</span>
        <button type="button" onClick={save} disabled={!dirty || busy} className={btnPrimary}>
          <Save size={14} aria-hidden="true" /> Save changes
        </button>
      </div>
    </div>
  )
}
