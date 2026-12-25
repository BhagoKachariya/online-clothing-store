import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import type { ProductVariant } from '../../types'
import { uid } from '../../lib/format'
import { cx } from './ui'

export interface VariantValue {
  colours: string[]
  sizes: string[]
  variants: ProductVariant[]
}

export function makeVariants(colours: string[], sizes: string[], existing: ProductVariant[]): ProductVariant[] {
  const next: ProductVariant[] = []
  for (const colour of colours) {
    for (const size of sizes) {
      const found = existing.find((v) => v.colour === colour && v.size === size)
      next.push(found ?? { id: uid('v-'), colour, size, stock: 0 })
    }
  }
  return next
}

const chipRemove = 'rounded-none p-0.5 text-ink/40 transition-colors hover:text-sale focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sale'
const addBtn = 'inline-flex shrink-0 items-center gap-1 rounded-none border border-ink/20 px-3 text-[11px] font-semibold uppercase tracking-[0.1em] transition-colors hover:border-ink hover:bg-ink hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none'

export default function VariantEditor({ value, onChange }: { value: VariantValue; onChange: (v: VariantValue) => void }) {
  const { colours, sizes, variants } = value
  const [colourInput, setColourInput] = useState('')
  const [sizeInput, setSizeInput] = useState('')

  const set = (patch: Partial<VariantValue>) => onChange({ ...value, ...patch })

  const addColours = () => {
    const parts = colourInput.split(',').map((s) => s.trim()).filter(Boolean)
    const fresh = parts.filter((p) => !colours.some((c) => c.toLowerCase() === p.toLowerCase()))
    if (!fresh.length) { setColourInput(''); return }
    const nextColours = [...colours, ...fresh]
    set({ colours: nextColours, variants: makeVariants(nextColours, sizes, variants) })
    setColourInput('')
  }

  const removeColour = (c: string) => {
    const nextColours = colours.filter((x) => x !== c)
    set({ colours: nextColours, variants: makeVariants(nextColours, sizes, variants) })
  }

  const addSizes = () => {
    const parts = sizeInput.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean)
    const fresh = parts.filter((p) => !sizes.some((s) => s.toLowerCase() === p.toLowerCase()))
    if (!fresh.length) { setSizeInput(''); return }
    const nextSizes = [...sizes, ...fresh]
    set({ sizes: nextSizes, variants: makeVariants(colours, nextSizes, variants) })
    setSizeInput('')
  }

  const removeSize = (s: string) => {
    const nextSizes = sizes.filter((x) => x !== s)
    set({ sizes: nextSizes, variants: makeVariants(colours, nextSizes, variants) })
  }

  const stockOf = (colour: string, size: string) => variants.find((v) => v.colour === colour && v.size === size)?.stock ?? 0

  const setStock = (colour: string, size: string, raw: string) => {
    const n = Math.max(0, Math.floor(Number(raw) || 0))
    const idx = variants.findIndex((v) => v.colour === colour && v.size === size)
    let next: ProductVariant[]
    if (idx >= 0) next = variants.map((v, i) => (i === idx ? { ...v, stock: n } : v))
    else next = [...variants, { id: uid('v-'), colour, size, stock: n }]
    set({ variants: next })
  }

  const total = variants.reduce((s, v) => s + (Number(v.stock) || 0), 0)

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink/55">Colours</p>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {colours.length === 0 && <span className="text-xs text-ink/40">No colours yet.</span>}
            {colours.map((c) => (
              <span key={c} className="inline-flex items-center gap-1 rounded-none border border-ink/15 bg-ink/[0.03] py-1 pl-2.5 pr-1.5 text-xs">
                {c}
                <button type="button" aria-label={`Remove colour ${c}`} onClick={() => removeColour(c)} className={chipRemove}><Trash2 size={12} /></button>
              </span>
            ))}
          </div>
          <div className="flex gap-1.5">
            <input value={colourInput} onChange={(e) => setColourInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addColours() } }}
              className="input !px-3 !py-2 text-xs" placeholder="e.g. Blush, Ivory" aria-label="Add colour" />
            <button type="button" onClick={addColours} className={addBtn}><Plus size={13} aria-hidden="true" /> Add</button>
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink/55">Sizes</p>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {sizes.length === 0 && <span className="text-xs text-ink/40">No sizes yet.</span>}
            {sizes.map((s) => (
              <span key={s} className="inline-flex items-center gap-1 rounded-none border border-ink/15 bg-ink/[0.03] py-1 pl-2.5 pr-1.5 text-xs">
                {s}
                <button type="button" aria-label={`Remove size ${s}`} onClick={() => removeSize(s)} className={chipRemove}><Trash2 size={12} /></button>
              </span>
            ))}
          </div>
          <div className="flex gap-1.5">
            <input value={sizeInput} onChange={(e) => setSizeInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSizes() } }}
              className="input !px-3 !py-2 text-xs" placeholder="e.g. S, M, L" aria-label="Add size" />
            <button type="button" onClick={addSizes} className={addBtn}><Plus size={13} aria-hidden="true" /> Add</button>
          </div>
        </div>
      </div>

      {colours.length > 0 && sizes.length > 0 ? (
        <div className="overflow-x-auto rounded-none border border-ink/10">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-[#f6f4f0]/70 text-[10px] uppercase tracking-[0.14em] text-ink/55">
                <th className="px-3 py-2 font-medium">Colour \ Size</th>
                {sizes.map((s) => <th key={s} className="px-3 py-2 text-center font-medium">{s}</th>)}
                <th className="px-3 py-2 text-right font-medium">Row total</th>
              </tr>
            </thead>
            <tbody>
              {colours.map((c) => (
                <tr key={c} className="border-t border-ink/10">
                  <td className="whitespace-nowrap px-3 py-2 font-medium">{c}</td>
                  {sizes.map((s) => (
                    <td key={s} className="px-2 py-1.5 text-center">
                      <input type="number" min={0} step={1} value={stockOf(c, s)}
                        onChange={(e) => setStock(c, s, e.target.value)}
                        aria-label={`${c} ${s} stock`}
                        className={cx(
                          'w-16 rounded-none border px-2 py-1.5 text-center text-sm outline-none transition-colors focus:border-ink focus-visible:ring-2 focus-visible:ring-ink/10',
                          stockOf(c, s) === 0 ? 'border-sale/30 bg-red-50/50 text-sale' : 'border-ink/15',
                        )} />
                    </td>
                  ))}
                  <td className="px-3 py-2 text-right text-sm tabular-nums">{sizes.reduce((sum, s) => sum + stockOf(c, s), 0)}</td>
                </tr>
              ))}
              <tr className="border-t border-ink/10 bg-[#f6f4f0]/60 text-xs">
                <td className="px-3 py-2 font-medium">Column total</td>
                {sizes.map((s) => <td key={s} className="px-3 py-2 text-center tabular-nums">{colours.reduce((sum, c) => sum + stockOf(c, s), 0)}</td>)}
                <td className="px-3 py-2 text-right font-semibold tabular-nums">{total}</td>
              </tr>
            </tbody>
          </table>
        </div>
      ) : (
        <p className="rounded-none border border-dashed border-ink/15 px-4 py-6 text-center text-xs text-ink/50">Add at least one colour and one size to manage stock per variant.</p>
      )}
      <p className="text-xs text-ink/50">Total stock: <span className="font-semibold text-ink">{total}</span>. The product shows as in stock when total stock is above zero.</p>
    </div>
  )
}
