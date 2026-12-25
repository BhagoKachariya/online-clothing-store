import { useMemo, useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { Product } from '../types'
import { useTable } from '../hooks/useTable'
import { money } from '../lib/format'
import ProductGrid from './ProductGrid/ProductGrid'

type Sort = 'featured' | 'low' | 'high'

interface FilterState {
  sizes: string[]
  colours: string[]
  price: 'all' | 'under-1999' | '2000-3999' | '4000-plus'
  sale: boolean
  inStock: boolean
}

const pill = (on: boolean) => `border rounded-full px-3 py-1.5 text-xs transition-colors motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${on ? 'border-ink bg-ink text-white' : 'border-ink/40 hover:border-ink hover:bg-ink/5'}`

export default function ProductListing({ products, empty }: { products: Product[]; empty?: string }) {
  // Load store settings so price filter labels use the admin-managed currency.
  useTable('settings')
  const priceRanges: { label: string; value: FilterState['price'] }[] = [
    { label: `Under ${money(1999)}`, value: 'under-1999' },
    { label: `${money(2000)} – ${money(3999)}`, value: '2000-3999' },
    { label: `${money(4000)} & above`, value: '4000-plus' },
  ]
  const [sort, setSort] = useState<Sort>('featured')
  const [filter, setFilter] = useState<FilterState>({ sizes: [], colours: [], price: 'all', sale: false, inStock: false })
  const [filtersOpen, setFiltersOpen] = useState(false)

  const allSizes = useMemo(() => Array.from(new Set(products.flatMap((p) => p.sizes))), [products])
  const allColours = useMemo(() => Array.from(new Set(products.flatMap((p) => p.colours))), [products])

  const activeCount = filter.sizes.length + filter.colours.length + (filter.price !== 'all' ? 1 : 0) + (filter.sale ? 1 : 0) + (filter.inStock ? 1 : 0)

  const shown = useMemo(() => {
    let list = products.filter((p) => {
      if (filter.sizes.length && !filter.sizes.some((s) => p.sizes.includes(s))) return false
      if (filter.colours.length && !filter.colours.some((c) => p.colours.includes(c))) return false
      if (filter.price === 'under-1999' && p.price >= 1999) return false
      if (filter.price === '2000-3999' && (p.price < 2000 || p.price >= 4000)) return false
      if (filter.price === '4000-plus' && p.price < 4000) return false
      if (filter.sale && p.compareAt <= p.price) return false
      if (filter.inStock && !p.inStock) return false
      return true
    })
    return sort === 'low' ? [...list].sort((a, b) => a.price - b.price) : sort === 'high' ? [...list].sort((a, b) => b.price - a.price) : list
  }, [products, filter, sort])

  const toggle = (arr: string[], value: string) => (arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value])

  const clearAll = () => setFilter({ sizes: [], colours: [], price: 'all', sale: false, inStock: false })

  return (
    <div>
      <div className="mb-6 border-b border-ink/10 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-full border border-ink/40 px-4 py-2 text-sm transition-colors hover:border-ink motion-reduce:transition-none md:hidden"
            aria-expanded={filtersOpen}
            aria-controls="pl-filters"
            onClick={() => setFiltersOpen((o) => !o)}
          >
            <SlidersHorizontal size={15} />
            {filtersOpen ? 'Hide filters' : 'Filters'}
            {activeCount > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1.5 text-[11px] text-white">{activeCount}</span>}
          </button>
          <div className="flex flex-wrap items-center gap-3 md:ml-auto">
            <label className="flex items-center gap-2 text-sm">
              Sort by
              <select className="border border-ink/40 px-2 py-1.5" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                <option value="featured">Featured</option>
                <option value="low">Price, low to high</option>
                <option value="high">Price, high to low</option>
              </select>
            </label>
            <span className="text-ink/60">{shown.length} products</span>
            {activeCount > 0 && (
              <button type="button" onClick={clearAll} className="text-xs underline underline-offset-4 hover:text-sale">Clear all</button>
            )}
          </div>
        </div>
        <div id="pl-filters" className={`${filtersOpen ? 'flex' : 'hidden'} mt-4 flex-col gap-5 md:mt-5 md:flex md:flex-row md:flex-wrap md:gap-8`}>
          <div className="flex flex-col gap-2">
            <p className="text-xs text-ink/60 uppercase tracking-wider">Size</p>
            <div className="flex flex-wrap gap-2">
              {allSizes.map((s) => {
                const on = filter.sizes.includes(s)
                return (
                  <button key={s} type="button" aria-pressed={on} className={pill(on)} onClick={() => setFilter({ ...filter, sizes: toggle(filter.sizes, s) })}>{s}</button>
                )
              })}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-xs text-ink/60 uppercase tracking-wider">Colour</p>
            <div className="flex flex-wrap gap-2">
              {allColours.map((c) => {
                const on = filter.colours.includes(c)
                return (
                  <button key={c} type="button" aria-pressed={on} className={pill(on)} onClick={() => setFilter({ ...filter, colours: toggle(filter.colours, c) })}>{c}</button>
                )
              })}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-xs text-ink/60 uppercase tracking-wider">Price</p>
            <div className="flex flex-wrap gap-2">
              {priceRanges.map((r) => {
                const on = filter.price === r.value
                return (
                  <button key={r.value} type="button" aria-pressed={on} className={pill(on)} onClick={() => setFilter({ ...filter, price: on ? 'all' : r.value })}>{r.label}</button>
                )
              })}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-xs text-ink/60 uppercase tracking-wider">Availability</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" aria-pressed={filter.sale} className={pill(filter.sale)} onClick={() => setFilter({ ...filter, sale: !filter.sale })}>On sale</button>
              <button type="button" aria-pressed={filter.inStock} className={pill(filter.inStock)} onClick={() => setFilter({ ...filter, inStock: !filter.inStock })}>In stock</button>
            </div>
          </div>
        </div>
      </div>
      <ProductGrid products={shown} empty={empty} />
    </div>
  )
}
