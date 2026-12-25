import { useMemo, useState } from 'react'
import { BarChart3, Download } from 'lucide-react'
import { useTable } from '../../hooks/useTable'
import { ORDER_STATUS_LABEL } from '../../lib/db'
import { downloadCsv, money, formatDate } from '../../lib/format'
import { Card, EmptyState, PageHeader, btnOutline, cx, inputSm, useToast } from '../../components/Admin/ui'

type Range = '7' | '30' | '90' | 'all'

export default function Reports() {
  const orders = useTable('orders')
  const products = useTable('products')
  const collections = useTable('collections')
  const coupons = useTable('coupons')
  const { toast } = useToast()
  const [range, setRange] = useState<Range>('30')

  const from = useMemo(() => {
    if (range === 'all') return null
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    d.setDate(d.getDate() - (Number(range) - 1))
    return d
  }, [range])

  const valid = useMemo(() => orders.filter((o) => {
    if (o.status === 'cancelled' || o.status === 'refunded') return false
    if (from && new Date(o.createdAt) < from) return false
    return true
  }), [orders, from])

  const revenue = valid.reduce((s, o) => s + o.total, 0)
  const discounts = valid.reduce((s, o) => s + o.discount, 0)
  const tax = valid.reduce((s, o) => s + o.tax, 0)
  const units = valid.reduce((s, o) => s + o.items.reduce((n, it) => n + it.qty, 0), 0)
  const aov = valid.length ? revenue / valid.length : 0

  const buckets = useMemo(() => {
    if (range === 'all') {
      const map = new Map<string, number>()
      for (const o of valid) {
        const d = new Date(o.createdAt)
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
        map.set(key, (map.get(key) ?? 0) + o.total)
      }
      return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => {
        const [y, m] = key.split('-')
        const label = new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' })
        return { key, label, value }
      })
    }
    const n = Number(range)
    const out: { key: string; label: string; value: number }[] = []
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date()
      d.setHours(0, 0, 0, 0)
      d.setDate(d.getDate() - i)
      const next = new Date(d)
      next.setDate(next.getDate() + 1)
      const value = valid.filter((o) => { const t = new Date(o.createdAt).getTime(); return t >= d.getTime() && t < next.getTime() }).reduce((s, o) => s + o.total, 0)
      out.push({ key: d.toISOString(), label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), value })
    }
    return out
  }, [valid, range])

  const maxBucket = Math.max(1, ...buckets.map((b) => b.value))
  const bestBucket = buckets.reduce((best, b) => (b.value > best.value ? b : best), buckets[0])
  const labelEvery = buckets.length > 45 ? 10 : buckets.length > 20 ? 5 : buckets.length > 10 ? 2 : 1
  const chartSummary = buckets.length
    ? `Sales over time (${range === 'all' ? 'by month' : 'daily'}). Total ${money(revenue)}. ${buckets.length} periods. Highest: ${bestBucket && bestBucket.value > 0 ? `${bestBucket.label}, ${money(bestBucket.value)}` : 'no sales'}.`
    : 'Sales over time. No sales in this period.'

  const productRows = useMemo(() => {
    const map = new Map<string, { name: string; units: number; revenue: number; orders: number }>()
    for (const o of valid) for (const it of o.items) {
      const cur = map.get(it.productId) ?? { name: it.name, units: 0, revenue: 0, orders: 0 }
      cur.units += it.qty
      cur.revenue += it.qty * it.unitPrice
      cur.orders += 1
      map.set(it.productId, cur)
    }
    return Array.from(map.entries()).map(([id, v]) => ({ id, ...v })).sort((a, b) => b.revenue - a.revenue)
  }, [valid])

  const collectionRows = useMemo(() => {
    const map = new Map<string, { title: string; units: number; revenue: number }>()
    for (const o of valid) for (const it of o.items) {
      const p = products.find((x) => x.id === it.productId)
      const cid = p?.collection ?? 'unknown'
      const title = collections.find((c) => c.id === cid)?.title ?? 'Unassigned'
      const cur = map.get(cid) ?? { title, units: 0, revenue: 0 }
      cur.units += it.qty
      cur.revenue += it.qty * it.unitPrice
      map.set(cid, cur)
    }
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue)
  }, [valid, products, collections])

  const couponRows = useMemo(() => {
    const map = new Map<string, { orders: number; discount: number }>()
    for (const o of valid) if (o.couponCode) {
      const cur = map.get(o.couponCode) ?? { orders: 0, discount: 0 }
      cur.orders += 1
      cur.discount += o.discount
      map.set(o.couponCode, cur)
    }
    return Array.from(map.entries()).map(([code, v]) => ({ code, ...v })).sort((a, b) => b.orders - a.orders)
  }, [valid])

  const exportOrders = () => {
    const rows: (string | number)[][] = [['Order', 'Date', 'Customer', 'Email', 'Status', 'Payment', 'Method', 'Items', 'Subtotal', 'Discount', 'Coupon', 'Shipping', 'Tax', 'Total']]
    for (const o of [...valid].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
      rows.push([
        o.number, formatDate(o.createdAt), o.customerName, o.customerEmail, ORDER_STATUS_LABEL[o.status], o.paymentStatus, o.paymentMethod,
        o.items.reduce((s, it) => s + it.qty, 0), o.subtotal, o.discount, o.couponCode ?? '', o.shipping, o.tax, o.total,
      ])
    }
    downloadCsv(`aurelia-orders-${range}.csv`, rows)
    toast(`Exported ${valid.length} order${valid.length === 1 ? '' : 's'} to CSV.`)
  }

  const exportProducts = () => {
    const rows: (string | number)[][] = [['ID', 'SKU', 'Name', 'Collection', 'Category', 'Status', 'Price', 'CompareAt', 'Stock', 'Variants', 'BestSeller', 'CreatedAt']]
    for (const p of products) {
      rows.push([p.id, p.sku ?? '', p.name, p.collection, p.category, p.status ?? 'active', p.price, p.compareAt, p.stock, p.variants?.length ?? 0, p.bestSeller ? 'yes' : 'no', formatDate(p.createdAt)])
    }
    downloadCsv('aurelia-products.csv', rows)
    toast(`Exported ${products.length} product${products.length === 1 ? '' : 's'} to CSV.`)
  }

  const summary = [
    ['Revenue', money(revenue)],
    ['Orders', String(valid.length)],
    ['Units sold', String(units)],
    ['Avg order value', money(aov)],
    ['Discounts given', money(discounts)],
    ['Tax collected', money(tax)],
  ]

  return (
    <div>
      <PageHeader title="Reports" subtitle="Sales performance and exports (cancelled and refunded orders excluded).">
        <select value={range} onChange={(e) => setRange(e.target.value as Range)} aria-label="Report range" className={cx(inputSm, 'w-auto')}>
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
          <option value="all">All time</option>
        </select>
        <button type="button" onClick={exportOrders} className={btnOutline}><Download size={13} aria-hidden="true" /> Orders CSV</button>
        <button type="button" onClick={exportProducts} className={btnOutline}><Download size={13} aria-hidden="true" /> Products CSV</button>
      </PageHeader>

      <dl className="mb-5 grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
        {summary.map(([label, value]) => (
          <Card key={label} className="min-w-0 p-4">
            <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink/45">{label}</dt>
            <dd className="mt-2 truncate font-serif text-2xl leading-none tabular-nums">{value}</dd>
          </Card>
        ))}
      </dl>

      <Card className="mb-5 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-xl font-normal">Sales over time</h2>
            <p className="text-xs text-ink/50">{range === 'all' ? 'By month' : 'Daily order value'}</p>
          </div>
          <span className="shrink-0 text-sm font-medium tabular-nums">{money(revenue)}</span>
        </div>
        {buckets.length === 0 ? (
          <EmptyState icon={<BarChart3 size={28} />} title="No sales in this period" text="Try a wider date range." />
        ) : (
          <div className="flex h-48 items-end gap-1 overflow-x-auto" role="img" aria-label={chartSummary}>
            {buckets.map((b, i) => (
              <div key={b.key} className="group flex h-full min-w-[10px] flex-1 flex-col items-center justify-end gap-1" title={`${b.label}: ${money(b.value)}`} aria-hidden="true">
                <div className={`w-full min-w-[4px] rounded-none transition-colors motion-reduce:transition-none ${b.value ? 'bg-ink/80 group-hover:bg-ink' : 'bg-ink/10'}`} style={{ height: `${Math.max(2, (b.value / maxBucket) * 100)}%` }} />
                <span className="h-3 whitespace-nowrap text-[9px] leading-none text-ink/40">{i % labelEvery === 0 ? b.label.split(' ')[0] : ''}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="min-w-0 overflow-hidden">
          <h2 className="border-b border-ink/10 px-5 py-3.5 font-serif text-xl font-normal">Product performance</h2>
          {productRows.length === 0 ? <p className="py-10 text-center text-sm text-ink/50">No product sales in this period.</p> : (
            <div className="max-h-96 overflow-auto">
              <table className="w-full min-w-[420px] text-left text-sm">
                <thead className="sticky top-0 bg-[#f6f4f0] text-[10px] uppercase tracking-[0.14em] text-ink/50">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Product</th>
                    <th className="px-4 py-2.5 text-center font-medium">Units</th>
                    <th className="px-5 py-2.5 text-right font-medium">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {productRows.map((r) => (
                    <tr key={r.id} className="border-t border-ink/5">
                      <td className="px-5 py-2.5 font-medium">{r.name}</td>
                      <td className="px-4 py-2.5 text-center tabular-nums">{r.units}</td>
                      <td className="whitespace-nowrap px-5 py-2.5 text-right tabular-nums">{money(r.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="min-w-0 space-y-5">
          <Card className="min-w-0 overflow-hidden">
            <h2 className="border-b border-ink/10 px-5 py-3.5 font-serif text-xl font-normal">Sales by collection</h2>
            {collectionRows.length === 0 ? <p className="py-10 text-center text-sm text-ink/50">No sales in this period.</p> : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[340px] text-left text-sm">
                  <thead className="bg-[#f6f4f0]/60 text-[10px] uppercase tracking-[0.14em] text-ink/50">
                    <tr>
                      <th className="px-5 py-2.5 font-medium">Collection</th>
                      <th className="px-4 py-2.5 text-center font-medium">Units</th>
                      <th className="px-5 py-2.5 text-right font-medium">Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {collectionRows.map((r) => (
                      <tr key={r.title} className="border-t border-ink/5">
                        <td className="px-5 py-2.5 font-medium">{r.title}</td>
                        <td className="px-4 py-2.5 text-center tabular-nums">{r.units}</td>
                        <td className="whitespace-nowrap px-5 py-2.5 text-right tabular-nums">{money(r.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card className="min-w-0 overflow-hidden">
            <h2 className="border-b border-ink/10 px-5 py-3.5 font-serif text-xl font-normal">Coupon usage</h2>
            {couponRows.length === 0 ? <p className="py-8 text-center text-sm text-ink/50">No coupons used in this period.</p> : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[340px] text-left text-sm">
                  <thead className="bg-[#f6f4f0]/60 text-[10px] uppercase tracking-[0.14em] text-ink/50">
                    <tr>
                      <th className="px-5 py-2.5 font-medium">Code</th>
                      <th className="px-4 py-2.5 text-center font-medium">Orders</th>
                      <th className="px-5 py-2.5 text-right font-medium">Discount given</th>
                    </tr>
                  </thead>
                  <tbody>
                    {couponRows.map((r) => (
                      <tr key={r.code} className="border-t border-ink/5">
                        <td className="px-5 py-2.5"><span className="rounded-none border border-ink/10 bg-ink/[0.04] px-2 py-0.5 font-mono text-xs tracking-wider">{r.code}</span></td>
                        <td className="px-4 py-2.5 text-center tabular-nums">{r.orders}</td>
                        <td className="whitespace-nowrap px-5 py-2.5 text-right tabular-nums">{money(r.discount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
          <p className="text-xs text-ink/45">Active coupons configured: {coupons.filter((c) => c.active).length}. Lifetime value is tracked per customer on their profile.</p>
        </div>
      </div>
    </div>
  )
}
