import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Copy, Edit2, Package, Plus, Search, Trash2 } from 'lucide-react'
import { useTable } from '../../hooks/useTable'
import { db } from '../../lib/db'
import { money } from '../../lib/format'
import {
  Badge, Card, Confirm, EmptyState, PageHeader, Pagination, btnOutline, btnPrimary, cx, iconBtn, iconBtnDanger, inputSm,
  productStatusLabel, productStatusTone, useToast,
} from '../../components/Admin/ui'
import Visual from '../../components/Visual'
import type { Product } from '../../types'

type SortKey = 'newest' | 'name' | 'price-asc' | 'price-desc' | 'stock-asc'

const PAGE_SIZE = 8

export default function Products() {
  const products = useTable('products')
  const collections = useTable('collections')
  const settings = useTable('settings')
  const navigate = useNavigate()
  const { toast } = useToast()

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | 'active' | 'draft' | 'archived'>('all')
  const [collection, setCollection] = useState('all')
  const [sort, setSort] = useState<SortKey>('newest')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [confirm, setConfirm] = useState<{ ids: string[]; label: string } | null>(null)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = products.filter((p) => {
      if (q && ![p.name, p.sku ?? '', p.category, p.collection].join(' ').toLowerCase().includes(q)) return false
      if (status !== 'all' && (p.status ?? 'active') !== status) return false
      if (collection !== 'all' && p.collection !== collection) return false
      return true
    })
    const sorted = [...list]
    switch (sort) {
      case 'name': sorted.sort((a, b) => a.name.localeCompare(b.name)); break
      case 'price-asc': sorted.sort((a, b) => a.price - b.price); break
      case 'price-desc': sorted.sort((a, b) => b.price - a.price); break
      case 'stock-asc': sorted.sort((a, b) => a.stock - b.stock); break
      default: sorted.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
    }
    return sorted
  }, [products, search, status, collection, sort])

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const shown = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)
  const allOnPageSelected = shown.length > 0 && shown.every((p) => selected.has(p.id))

  const resetFilters = () => { setSearch(''); setStatus('all'); setCollection('all'); setSort('newest'); setPage(1) }
  const anyFilter = search !== '' || status !== 'all' || collection !== 'all' || sort !== 'newest'

  const toggle = (id: string) => setSelected((cur) => { const n = new Set(cur); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const togglePage = () => setSelected((cur) => {
    const n = new Set(cur)
    if (allOnPageSelected) shown.forEach((p) => n.delete(p.id)); else shown.forEach((p) => n.add(p.id))
    return n
  })

  const doDelete = async (ids: string[]) => {
    await db.products.remove(ids)
    setSelected((cur) => { const n = new Set(cur); ids.forEach((id) => n.delete(id)); return n })
    toast(ids.length > 1 ? `${ids.length} products deleted.` : 'Product deleted.')
  }

  const duplicate = async (p: Product) => {
    const copy = await db.products.duplicate(p.id)
    if (copy) toast(`Duplicated as "${copy.name}" (draft).`)
  }

  const bulk = async (action: 'active' | 'archived' | 'delete') => {
    const ids = Array.from(selected)
    if (!ids.length) return
    if (action === 'delete') { setConfirm({ ids, label: `${ids.length} selected products` }); return }
    await db.products.bulkStatus(ids, action)
    toast(`${ids.length} products marked as ${action}.`)
    setSelected(new Set())
  }

  return (
    <div>
      <PageHeader title="Products" subtitle={`${products.length} products · ${products.filter((p) => (p.status ?? 'active') === 'active').length} active`}>
        <Link to="/admin/products/new" className={btnPrimary}><Plus size={14} aria-hidden="true" /> Add product</Link>
      </PageHeader>

      <Card className="mb-4 p-3">
        <div className="flex flex-col gap-2 md:flex-row md:items-center">
          <div className="relative min-w-0 flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" aria-hidden="true" />
            <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} placeholder="Search name, SKU, category…" aria-label="Search products"
              className={cx(inputSm, 'pl-9')} />
          </div>
          <select value={status} onChange={(e) => { setStatus(e.target.value as typeof status); setPage(1) }} aria-label="Filter by status" className={cx(inputSm, 'md:w-auto')}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
          <select value={collection} onChange={(e) => { setCollection(e.target.value); setPage(1) }} aria-label="Filter by collection" className={cx(inputSm, 'md:w-auto')}>
            <option value="all">All collections</option>
            {collections.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort products" className={cx(inputSm, 'md:w-auto')}>
            <option value="newest">Newest first</option>
            <option value="name">Name A–Z</option>
            <option value="price-asc">Price low → high</option>
            <option value="price-desc">Price high → low</option>
            <option value="stock-asc">Stock low → high</option>
          </select>
          {anyFilter && (
            <button type="button" onClick={resetFilters} className="rounded-none px-1 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] underline underline-offset-2 transition-colors hover:text-sale focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
              Clear
            </button>
          )}
        </div>
      </Card>

      {selected.size > 0 && (
        <div className="animate-search-down mb-4 flex flex-wrap items-center gap-2 rounded-none border border-ink/15 border-l-2 border-l-ink bg-white px-3 py-2.5 text-xs" role="region" aria-label="Bulk actions">
          <span className="font-medium tabular-nums" aria-live="polite">{selected.size} selected</span>
          <button type="button" onClick={() => bulk('active')} className="rounded-none border border-ink/20 bg-white px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors hover:border-ink hover:bg-ink hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none">Set active</button>
          <button type="button" onClick={() => bulk('archived')} className="rounded-none border border-ink/20 bg-white px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors hover:border-ink hover:bg-ink hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none">Archive</button>
          <button type="button" onClick={() => bulk('delete')} className="rounded-none border border-sale/40 bg-white px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-sale transition-colors hover:border-sale hover:bg-sale hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sale motion-reduce:transition-none">Delete</button>
          <button type="button" onClick={() => setSelected(new Set())} className="ml-auto rounded-none px-1 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink/55 underline underline-offset-2 transition-colors hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">Clear selection</button>
        </div>
      )}

      <Card className="overflow-hidden">
        {shown.length === 0 ? (
          <EmptyState icon={<Package size={30} />} title={products.length === 0 ? 'No products yet' : 'No products match these filters'}
            text={products.length === 0 ? 'Add your first product to start selling.' : 'Try clearing the search or filters.'}
            action={anyFilter
              ? <button type="button" onClick={resetFilters} className={btnOutline}>Clear filters</button>
              : <Link to="/admin/products/new" className={btnPrimary}>Add product</Link>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-ink/10 bg-[#f6f4f0]/60 text-[10px] uppercase tracking-[0.14em] text-ink/50">
                  <th className="w-10 px-3 py-3">
                    <input type="checkbox" checked={allOnPageSelected} onChange={togglePage} aria-label="Select all on page" className="h-4 w-4 cursor-pointer accent-ink" />
                  </th>
                  <th className="px-3 py-3 font-medium">Product</th>
                  <th className="px-3 py-3 font-medium">Collection</th>
                  <th className="px-3 py-3 text-right font-medium">Price</th>
                  <th className="px-3 py-3 text-center font-medium">Stock</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((p) => {
                  const low = p.stock <= settings.lowStockThreshold
                  return (
                    <tr key={p.id} className="border-b border-ink/5 last:border-0 hover:bg-ink/[0.02]">
                      <td className="px-3 py-3">
                        <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggle(p.id)} aria-label={`Select ${p.name}`} className="h-4 w-4 cursor-pointer accent-ink" />
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-14 w-11 shrink-0 overflow-hidden rounded-none border border-ink/10 bg-[#f6f4f0]"><Visual id={p.images[0] ?? ''} className="h-full w-full" /></div>
                          <div className="min-w-0">
                            <Link to={`/admin/products/${p.id}`} className="block max-w-[240px] truncate font-medium hover:underline">{p.name}</Link>
                            <p className="text-xs text-ink/50">{p.sku || '—'} · {p.category || 'Uncategorised'}{p.bestSeller ? ' · Best seller' : ''}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-ink/70">{collections.find((c) => c.id === p.collection)?.title ?? p.collection ?? '—'}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-right">
                        <span className="font-medium">{money(p.price)}</span>
                        {p.compareAt > p.price && <span className="block text-xs text-ink/40 line-through">{money(p.compareAt)}</span>}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span className={`font-medium ${p.stock === 0 ? 'text-sale' : low ? 'text-amber-700' : ''}`}>{p.stock === 0 ? 'Out' : p.stock}</span>
                      </td>
                      <td className="px-3 py-3"><Badge tone={productStatusTone(p.status)}>{productStatusLabel(p.status)}</Badge></td>
                      <td className="px-3 py-3">
                        <div className="flex items-center justify-end gap-0.5">
                          <button type="button" onClick={() => navigate(`/admin/products/${p.id}`)} className={iconBtn} aria-label={`Edit ${p.name}`} title="Edit"><Edit2 size={15} /></button>
                          <button type="button" onClick={() => duplicate(p)} className={iconBtn} aria-label={`Duplicate ${p.name}`} title="Duplicate"><Copy size={15} /></button>
                          <button type="button" onClick={() => setConfirm({ ids: [p.id], label: p.name })} className={iconBtnDanger} aria-label={`Delete ${p.name}`} title="Delete"><Trash2 size={15} /></button>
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

      <div className="mt-4">
        <Pagination page={current} pages={pages} total={filtered.length} onChange={setPage} />
      </div>

      <Confirm open={!!confirm} title="Delete product" danger
        message={confirm ? `Delete ${confirm.label}? This cannot be undone. Existing orders keep their own copy of the item details.` : ''}
        onConfirm={() => { if (confirm) doDelete(confirm.ids) }} onClose={() => setConfirm(null)} />
    </div>
  )
}
