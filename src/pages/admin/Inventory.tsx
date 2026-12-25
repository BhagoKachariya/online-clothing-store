import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Boxes, Minus, Plus, Search } from 'lucide-react'
import { useTable } from '../../hooks/useTable'
import { usePaginatedTable } from '../../hooks/usePaginatedTable'
import { db } from '../../lib/db'
import { Badge, Card, EmptyState, PageHeader, Pagination, StatCard, btnOutline, cx, inputSm, useToast } from '../../components/Admin/ui'
import { api } from '../../lib/api'

interface Row {
  productId: string
  productName: string
  sku: string
  variantId: string | null
  variantLabel: string
  stock: number
  status?: string
}

type SortKey = 'stock-asc' | 'stock-desc' | 'name'

const adjustBtn = 'inline-flex items-center justify-center rounded-none border border-ink/20 p-1.5 text-xs transition-colors hover:border-ink hover:bg-ink hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-ink/20 disabled:hover:bg-transparent disabled:hover:text-ink motion-reduce:transition-none'

const PAGE_SIZE = 12

export default function Inventory() {
  const settings = useTable('settings')
  const { toast } = useToast()
  const [search, setSearch] = useState('')
  const [lowOnly, setLowOnly] = useState(false)
  const [sort, setSort] = useState<SortKey>('stock-asc')
  const [announcement, setAnnouncement] = useState('')

  const threshold = settings.lowStockThreshold

  const fetchPage = useCallback(
    (page: number) => api.products.list({ page, limit: PAGE_SIZE }),
    []
  )
  const productsPage = usePaginatedTable(fetchPage, PAGE_SIZE)

  const { items: products, total, page, pages, setPage } = productsPage

  // Flatten variants of the products on the current page.
  const rows = useMemo(() => {
    const out: Row[] = []
    for (const p of products) {
      if (p.status === 'archived') continue
      if (p.variants && p.variants.length) {
        for (const v of p.variants) {
          out.push({ productId: p.id, productName: p.name, sku: p.sku ?? '', variantId: v.id, variantLabel: `${v.colour} / ${v.size}`, stock: v.stock, status: p.status })
        }
      } else {
        out.push({ productId: p.id, productName: p.name, sku: p.sku ?? '', variantId: null, variantLabel: 'Default', stock: p.stock, status: p.status })
      }
    }
    return out
  }, [products])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return rows.filter((r) => {
      if (lowOnly && r.stock > threshold) return false
      if (q && ![r.productName, r.sku, r.variantLabel].join(' ').toLowerCase().includes(q)) return false
      return true
    }).sort((a, b) => {
      if (sort === 'name') return a.productName.localeCompare(b.productName) || a.variantLabel.localeCompare(b.variantLabel)
      return sort === 'stock-desc' ? b.stock - a.stock : a.stock - b.stock
    })
  }, [rows, search, lowOnly, threshold, sort])

  const totalUnits = rows.reduce((s, r) => s + r.stock, 0)
  const outOfStock = rows.filter((r) => r.stock === 0).length
  const lowCount = rows.filter((r) => r.stock > 0 && r.stock <= threshold).length
  const anyFilter = search.trim() !== '' || lowOnly
  const clear = () => { setSearch(''); setLowOnly(false); setPage(1) }

  const adjust = (r: Row, delta: number) => {
    db.inventory.adjust(r.productId, r.variantId, delta)
    const next = Math.max(0, r.stock + delta)
    setAnnouncement(`${r.productName}, ${r.variantLabel}: ${next} in stock.`)
    if (next === 0) toast(`${r.productName} (${r.variantLabel}) is now out of stock.`, 'info')
  }

  return (
    <div>
      <PageHeader title="Inventory" subtitle={`Stock levels across variants · low-stock threshold is ${threshold} units`} />

      <p className="sr-only" role="status" aria-live="polite">{announcement}</p>

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <StatCard label="Total units" value={totalUnits.toLocaleString('en-IN')} hint={`${rows.length} variants tracked`} icon={<Boxes size={18} />} />
        <StatCard label="Low stock" value={String(lowCount)} hint={`1–${threshold} units remaining`} />
        <StatCard label="Out of stock" value={String(outOfStock)} hint="Variants with zero units" />
      </div>

      <Card className="mb-4 p-3">
        <div className="flex flex-col gap-2 md:flex-row md:items-center">
          <div className="relative min-w-0 flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" aria-hidden="true" />
            <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} placeholder="Search product, SKU or variant…" aria-label="Search inventory"
              className={cx(inputSm, 'pl-9')} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" className="h-4 w-4 cursor-pointer accent-ink" checked={lowOnly} onChange={(e) => { setLowOnly(e.target.checked); setPage(1) }} />
              Low / out of stock only
            </label>
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort inventory" className={cx(inputSm, 'md:w-auto')}>
              <option value="stock-asc">Stock low → high</option>
              <option value="stock-desc">Stock high → low</option>
              <option value="name">Product A–Z</option>
            </select>
            {anyFilter && (
              <button type="button" onClick={clear} className="rounded-none px-1 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] underline underline-offset-2 transition-colors hover:text-sale focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
                Clear
              </button>
            )}
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState icon={<Boxes size={30} />} title="Nothing to show" text="No variants match the current filter."
            action={anyFilter ? <button type="button" onClick={clear} className={btnOutline}>Clear filters</button> : undefined} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-ink/10 bg-[#f6f4f0]/60 text-[10px] uppercase tracking-[0.14em] text-ink/50">
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Variant</th>
                  <th className="px-4 py-3 text-center font-medium">Stock</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Adjust</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => {
                  const label = `${r.productName} ${r.variantLabel}`
                  return (
                    <tr key={`${r.productId}-${r.variantId ?? 'default'}`} className="border-b border-ink/5 last:border-0 hover:bg-ink/[0.02]">
                      <td className="px-4 py-3">
                        <Link to={`/admin/products/${r.productId}`} className="font-medium hover:underline">{r.productName}</Link>
                        <p className="text-xs text-ink/50">{r.sku || '—'}</p>
                      </td>
                      <td className="px-4 py-3 text-ink/70">{r.variantLabel}</td>
                      <td className="px-4 py-3 text-center text-base font-semibold tabular-nums">{r.stock}</td>
                      <td className="px-4 py-3">
                        {r.stock === 0 ? <Badge tone="red">Out of stock</Badge> : r.stock <= threshold ? <Badge tone="amber">Low stock</Badge> : <Badge tone="green">In stock</Badge>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" onClick={() => adjust(r, -1)} disabled={r.stock === 0} aria-label={`Remove one from ${label}`} title="Remove one" className={adjustBtn}><Minus size={13} /></button>
                          <button type="button" onClick={() => adjust(r, 1)} aria-label={`Add one to ${label}`} title="Add one" className={adjustBtn}><Plus size={13} /></button>
                          <button type="button" onClick={() => adjust(r, 5)} aria-label={`Add five to ${label}`} className={cx(adjustBtn, 'px-2')}>+5</button>
                          <button type="button" onClick={() => adjust(r, 10)} aria-label={`Add ten to ${label}`} className={cx(adjustBtn, 'px-2')}>+10</button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <p className="mt-3 text-xs text-ink/50">Changes are saved immediately. Archived products are excluded; edit a product to change its status. Products are paged server-side; variants shown belong to the products on the current page.</p>

      <div className="mt-4">
        <Pagination page={page} pages={pages} total={total} onChange={setPage} />
      </div>
    </div>
  )
}
