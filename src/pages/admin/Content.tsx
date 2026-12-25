import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, Plus, RotateCcw, Save, Star, Trash2 } from 'lucide-react'
import { useTable } from '../../hooks/useTable'
import { db } from '../../lib/db'
import { uid } from '../../lib/format'
import { Card, Field, PageHeader, btnOutline, btnPrimary, cx, focusById, iconBtn, iconBtnDanger, useToast } from '../../components/Admin/ui'
import ImageUploader from '../../components/Admin/ImageUploader'
import type { StoreContent } from '../../types'

export default function Content() {
  const content = useTable('content')
  const { toast } = useToast()
  const [draft, setDraft] = useState<StoreContent>(() => JSON.parse(JSON.stringify(content)) as StoreContent)
  useEffect(() => { setDraft(JSON.parse(JSON.stringify(content))) }, [content])
  const [errors, setErrors] = useState<Record<string, string>>({})

  const dirty = JSON.stringify(draft) !== JSON.stringify(content)

  const clearError = (key: string) => setErrors((e) => {
    if (!(key in e)) return e
    const next = { ...e }
    delete next[key]
    return next
  })

  const reset = () => {
    if (!dirty) return
    setDraft(JSON.parse(JSON.stringify(content)) as StoreContent)
    setErrors({})
    toast('Changes discarded.', 'info')
  }

  const save = async () => {
    const er: Record<string, string> = {}
    const order: { key: string; fieldId: string }[] = []
    if (!draft.announcement.trim()) {
      er.ann = 'Announcement text cannot be empty.'
      order.push({ key: 'ann', fieldId: 'ct-ann' })
    }
    for (const s of draft.heroSlides) {
      if (!s.heading.trim()) {
        er[`h-${s.id}`] = 'Heading is required.'
        order.push({ key: `h-${s.id}`, fieldId: `slide-h-${s.id}` })
      }
      if (!s.to.trim()) {
        er[`l-${s.id}`] = 'Link target is required.'
        order.push({ key: `l-${s.id}`, fieldId: `slide-l-${s.id}` })
      }
    }
    for (const t of draft.testimonials) {
      if (!t.name.trim()) {
        er[`n-${t.id}`] = 'Customer name is required.'
        order.push({ key: `n-${t.id}`, fieldId: `t-n-${t.id}` })
      }
      if (!t.text.trim()) {
        er[`t-${t.id}`] = 'Quote is required.'
        order.push({ key: `t-${t.id}`, fieldId: `t-t-${t.id}` })
      }
    }
    setErrors(er)
    if (order.length) {
      focusById(order[0].fieldId)
      toast('Please fix the highlighted fields.', 'error')
      return
    }
    await db.content.update(draft)
    toast('Store content saved.')
  }

  // hero slides
  const updateSlide = (i: number, patch: Partial<StoreContent['heroSlides'][number]>, errorKeys: string[] = []) => {
    setDraft((d) => ({ ...d, heroSlides: d.heroSlides.map((s, idx) => (idx === i ? { ...s, ...patch } : s)) }))
    errorKeys.forEach(clearError)
  }
  const moveSlide = (i: number, dir: -1 | 1) => setDraft((d) => {
    const j = i + dir
    if (j < 0 || j >= d.heroSlides.length) return d
    const list = [...d.heroSlides]
    ;[list[i], list[j]] = [list[j], list[i]]
    return { ...d, heroSlides: list }
  })
  const addSlide = () => setDraft((d) => ({
    ...d,
    heroSlides: [...d.heroSlides, { id: uid('slide-'), heading: '', text: '', cta: 'Shop now', to: '/collections', image: 'banner-1' }],
  }))
  const removeSlide = (i: number) => setDraft((d) => ({ ...d, heroSlides: d.heroSlides.filter((_, idx) => idx !== i) }))

  // testimonials
  const updateTestimonial = (i: number, patch: Partial<StoreContent['testimonials'][number]>, errorKeys: string[] = []) => {
    setDraft((d) => ({ ...d, testimonials: d.testimonials.map((t, idx) => (idx === i ? { ...t, ...patch } : t)) }))
    errorKeys.forEach(clearError)
  }
  const addTestimonial = () => setDraft((d) => ({
    ...d,
    testimonials: [...d.testimonials, { id: uid('t-'), name: '', text: '', stars: 5 }],
  }))
  const removeTestimonial = (i: number) => setDraft((d) => ({ ...d, testimonials: d.testimonials.filter((_, idx) => idx !== i) }))

  return (
    <div>
      <PageHeader title="Store content" subtitle="Edit the announcement bar, home page hero slides and customer testimonials.">
        <button type="button" onClick={reset} disabled={!dirty} className={btnOutline}>
          <RotateCcw size={13} aria-hidden="true" /> Discard
        </button>
        <button type="button" onClick={save} className={btnPrimary}>
          <Save size={14} aria-hidden="true" /> Save changes
        </button>
      </PageHeader>

      <p className="sr-only" role="status" aria-live="polite">{dirty ? 'You have unsaved content changes.' : ''}</p>

      <div className="space-y-5">
        <Card className="p-5">
          <h2 className="mb-1 font-serif text-xl font-normal">Announcement bar</h2>
          <p className="mb-3 text-xs text-ink/50">Shown at the very top of every storefront page.</p>
          <Field label="Announcement text" htmlFor="ct-ann" error={errors.ann}>
            <input
              id="ct-ann"
              className="input"
              value={draft.announcement}
              onChange={(e) => { setDraft({ ...draft, announcement: e.target.value }); clearError('ann') }}
              placeholder="Free shipping on orders above ₹1,999…"
            />
          </Field>
        </Card>

        <Card className="p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-xl font-normal">Home hero slides</h2>
              <p className="text-xs text-ink/50">Carousel at the top of the home page. First slide is shown first.</p>
            </div>
            <button type="button" onClick={addSlide} className={btnOutline}><Plus size={13} aria-hidden="true" /> Add slide</button>
          </div>
          {draft.heroSlides.length === 0 ? (
            <p className="rounded-none border border-dashed border-ink/15 px-4 py-8 text-center text-sm text-ink/50">No slides. Add one to show a hero banner on the home page.</p>
          ) : (
            <div className="space-y-4">
              {draft.heroSlides.map((s, i) => (
                <div key={s.id} className="rounded-none border border-ink/10 p-4 sm:p-5">
                  <div className="mb-4 flex items-center justify-between gap-2 border-b border-ink/10 pb-3">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink/50">Slide {i + 1}</p>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => moveSlide(i, -1)} disabled={i === 0} aria-label={`Move slide ${i + 1} up`} title="Move up" className={iconBtn}><ArrowUp size={14} /></button>
                      <button type="button" onClick={() => moveSlide(i, 1)} disabled={i === draft.heroSlides.length - 1} aria-label={`Move slide ${i + 1} down`} title="Move down" className={iconBtn}><ArrowDown size={14} /></button>
                      <button type="button" onClick={() => removeSlide(i)} aria-label={`Remove slide ${i + 1}`} title="Remove slide" className={iconBtnDanger}><Trash2 size={14} /></button>
                    </div>
                  </div>
                  <div className="grid gap-4 md:grid-cols-3">
                    <div className="min-w-0 space-y-3 md:col-span-2">
                      <Field label="Heading" htmlFor={`slide-h-${s.id}`} error={errors[`h-${s.id}`]}>
                        <input id={`slide-h-${s.id}`} className="input" value={s.heading} onChange={(e) => updateSlide(i, { heading: e.target.value }, [`h-${s.id}`])} placeholder="Clothes made to be lived in" />
                      </Field>
                      <Field label="Subtext" htmlFor={`slide-t-${s.id}`}>
                        <textarea id={`slide-t-${s.id}`} rows={2} className="input" value={s.text} onChange={(e) => updateSlide(i, { text: e.target.value })} placeholder="Short supporting line…" />
                      </Field>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Button label" htmlFor={`slide-c-${s.id}`}>
                          <input id={`slide-c-${s.id}`} className="input" value={s.cta} onChange={(e) => updateSlide(i, { cta: e.target.value })} placeholder="Shop now" />
                        </Field>
                        <Field label="Link target" htmlFor={`slide-l-${s.id}`} hint="e.g. /collections or /collections/occasion" error={errors[`l-${s.id}`]}>
                          <input id={`slide-l-${s.id}`} className="input" value={s.to} onChange={(e) => updateSlide(i, { to: e.target.value }, [`l-${s.id}`])} placeholder="/collections" />
                        </Field>
                      </div>
                    </div>
                    <div className="min-w-0">
                      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink/55">Background image</p>
                      <ImageUploader max={1} value={s.image ? [s.image] : []} onChange={(refs) => updateSlide(i, { image: refs[0] ?? 'banner-1' })} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-xl font-normal">Testimonials</h2>
              <p className="text-xs text-ink/50">Shown in the “What our customers say” section on the home page.</p>
            </div>
            <button type="button" onClick={addTestimonial} className={btnOutline}><Plus size={13} aria-hidden="true" /> Add testimonial</button>
          </div>
          {draft.testimonials.length === 0 ? (
            <p className="rounded-none border border-dashed border-ink/15 px-4 py-8 text-center text-sm text-ink/50">No testimonials yet.</p>
          ) : (
            <div className="space-y-4">
              {draft.testimonials.map((t, i) => (
                <div key={t.id} className="rounded-none border border-ink/10 p-4 sm:p-5">
                  <div className="mb-4 flex items-center justify-between gap-2 border-b border-ink/10 pb-3">
                    <div className="flex items-center gap-1" aria-hidden="true">
                      {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={14} fill={n <= t.stars ? '#a8802f' : 'none'} color="#a8802f" />)}
                    </div>
                    <button type="button" onClick={() => removeTestimonial(i)} aria-label={`Remove testimonial ${i + 1}`} title="Remove testimonial" className={iconBtnDanger}><Trash2 size={14} /></button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Field label="Customer name" htmlFor={`t-n-${t.id}`} error={errors[`n-${t.id}`]}>
                      <input id={`t-n-${t.id}`} className="input" value={t.name} onChange={(e) => updateTestimonial(i, { name: e.target.value }, [`n-${t.id}`])} placeholder="Priya Shah" />
                    </Field>
                    <Field label="Rating" htmlFor={`t-s-${t.id}`}>
                      <select id={`t-s-${t.id}`} className="input" value={t.stars} onChange={(e) => updateTestimonial(i, { stars: Number(e.target.value) })}>
                        {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n === 1 ? '' : 's'}</option>)}
                      </select>
                    </Field>
                    <div className="sm:col-span-3">
                      <Field label="Quote" htmlFor={`t-t-${t.id}`} error={errors[`t-${t.id}`]}>
                        <textarea id={`t-t-${t.id}`} rows={2} className="input" value={t.text} onChange={(e) => updateTestimonial(i, { text: e.target.value }, [`t-${t.id}`])} placeholder="What the customer said…" />
                      </Field>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
        <span className={cx('text-xs', dirty ? 'text-amber-700' : 'text-ink/45')} aria-live="polite">{dirty ? 'Unsaved changes' : 'All changes saved'}</span>
        <button type="button" onClick={save} className={btnPrimary}><Save size={14} aria-hidden="true" /> Save changes</button>
      </div>
    </div>
  )
}
