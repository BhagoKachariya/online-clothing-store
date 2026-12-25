import { Link } from 'react-router-dom'
import { IndianRupee, ShoppingBag, Users, Package, Star, ArrowRight, TrendingUp, Boxes, Ticket } from 'lucide-react'
import { useTable } from '../../hooks/useTable'
import { Badge, Card, PageHeader, StatCard, orderStatusTone, paymentTone, EmptyState, btnOutline, btnPrimary } from '../../components/Admin/ui'
import { money, formatDate } from '../../lib/format'
import { ORDER_STATUS_LABEL } from '../../lib/db'
import Visual from '../../components/Visual'

export default function Dashboard() {
  const orders = useTable('orders')
  const products = useTable('products')
  const customers = useTable('customers')
  const reviews = useTable('reviews')
  const coupons = useTable('coupons')
  const settings = useTable('settings')

  const valid = orders.filter((o) => o.status !== 'cancelled' && o.status !== 'refunded')
  const revenue = valid.reduce((s, o) => s + o.total, 0)
  const aov = valid.length ? revenue / valid.length : 0
  const activeProducts = products.filter((p) => !p.status || p.status === 'active')

  const lowStock: { productId: string; name: string; variant: string; stock: number }[] = []
  for (const p of products) {
    if (p.status === 'archived') continue
    if (p.variants && p.variants.length) {
      for (const v of p.variants) if (v.stock <= settings.lowStockThreshold) lowStock.push({ productId: p.id, name: p.name, variant: `${v.colour} / ${v.size}`, stock: v.stock })
    } else if (p.stock <= settings.lowStockThreshold) {
      lowStock.push({ productId: p.id, name: p.name, variant: 'Default', stock: p.stock })
    }
  }
  lowStock.sort((a, b) => a.stock - b.stock)

  const pendingReviews = reviews.filter((r) => r.status === 'pending').length
  const activeCoupons = coupons.filter((c) => c.active).length

  // last 14 days sales
  const days: { key: string; label: string; value: number }[] = []
  for (let i = 13; i >= 0; i--) {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    d.setDate(d.getDate() - i)
    const next = new Date(d)
    next.setDate(next.getDate() + 1)
    const value = valid
      .filter((o) => { const t = new Date(o.createdAt).getTime(); return t >= d.getTime() && t < next.getTime() })
      .reduce((s, o) => s + o.total, 0)
    days.push({ key: d.toISOString(), label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), value })
  }
  const maxDay = Math.max(1, ...days.map((d) => d.value))
  const totalDays = days.reduce((s, d) => s + d.value, 0)
  const bestDay = days.reduce((best, d) => (d.value > best.value ? d : best), days[0])
  const chartSummary = `Daily sales for the last 14 days. Total ${money(totalDays)}. Highest day: ${bestDay.value > 0 ? `${bestDay.label}, ${money(bestDay.value)}` : 'no sales'}.`

  // top products
  const soldMap = new Map<string, { name: string; qty: number; revenue: number }>()
  for (const o of valid) {
    for (const it of o.items) {
      const cur = soldMap.get(it.productId) ?? { name: it.name, qty: 0, revenue: 0 }
      cur.qty += it.qty
      cur.revenue += it.qty * it.unitPrice
      soldMap.set(it.productId, cur)
    }
  }
  const topProducts = Array.from(soldMap.entries()).map(([id, v]) => ({ id, ...v })).sort((a, b) => b.revenue - a.revenue).slice(0, 5)

  const recentOrders = [...orders].sort((a, b) => +(new Date(b.createdAt)) - +(new Date(a.createdAt))).slice(0, 6)

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" subtitle={`Store overview · ${formatDate(new Date().toISOString())}`}>
        <Link to="/admin/reports" className={btnOutline}><TrendingUp size={14} aria-hidden="true" /> View reports</Link>
        <Link to="/admin/products/new" className={btnPrimary}><Package size={14} aria-hidden="true" /> Add product</Link>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Revenue" value={money(revenue)} hint={`${valid.length} orders excluding cancelled & refunded`} icon={<IndianRupee size={18} />} to="/admin/orders" />
        <StatCard label="Orders" value={String(orders.length)} hint={`${orders.filter((o) => o.status === 'pending').length} pending`} icon={<ShoppingBag size={18} />} to="/admin/orders" />
        <StatCard label="Average order value" value={money(aov)} hint="Excluding cancelled & refunded" icon={<TrendingUp size={18} />} />
        <StatCard label="Customers" value={String(customers.length)} hint={`${customers.filter((c) => c.blocked).length} blocked`} icon={<Users size={18} />} to="/admin/customers" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active products" value={String(activeProducts.length)} hint={`${products.length} total`} icon={<Package size={18} />} to="/admin/products" />
        <StatCard label="Low stock alerts" value={String(lowStock.length)} hint={`Threshold ≤ ${settings.lowStockThreshold} units`} icon={<Boxes size={18} />} to="/admin/inventory" />
        <StatCard label="Pending reviews" value={String(pendingReviews)} hint={`${reviews.length} total reviews`} icon={<Star size={18} />} to="/admin/reviews" />
        <StatCard label="Active coupons" value={String(activeCoupons)} hint={`${coupons.length} total`} icon={<Ticket size={18} />} to="/admin/coupons" />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="min-w-0 p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-normal">Sales · last 14 days</h2>
              <p className="text-xs text-ink/50">Daily order value (excluding cancelled & refunded)</p>
            </div>
            <span className="shrink-0 text-sm font-medium tabular-nums">{money(totalDays)}</span>
          </div>
          <div className="flex h-44 items-end gap-1.5" role="img" aria-label={chartSummary}>
            {days.map((d) => (
              <div key={d.key} className="group flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${d.label}: ${money(d.value)}`}>
                <span className="text-[10px] text-ink/50 opacity-0 transition-opacity group-hover:opacity-100 motion-reduce:transition-none">{d.value ? money(d.value) : ''}</span>
                <div className={`w-full rounded-none transition-colors motion-reduce:transition-none ${d.value ? 'bg-ink/80 group-hover:bg-ink' : 'bg-ink/10'}`} style={{ height: `${Math.max(2, (d.value / maxDay) * 100)}%` }} />
                <span className="hidden text-[9px] text-ink/40 sm:block">{d.label.split(' ')[0]}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="min-w-0 p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-serif text-xl font-normal">Low stock</h2>
            <Link to="/admin/inventory" className="text-xs underline hover:text-sale">Inventory</Link>
          </div>
          {lowStock.length === 0 ? (
            <p className="py-10 text-center text-sm text-ink/50">All variants are well stocked.</p>
          ) : (
            <ul className="space-y-2">
              {lowStock.slice(0, 6).map((l, i) => (
                <li key={i} className="flex items-center justify-between gap-2 rounded-none border border-ink/10 px-3 py-2">
                  <div className="min-w-0">
                    <Link to={`/admin/products/${l.productId}`} className="block truncate text-sm font-medium hover:underline">{l.name}</Link>
                    <p className="truncate text-xs text-ink/50">{l.variant}</p>
                  </div>
                  <Badge tone={l.stock === 0 ? 'red' : 'amber'}>{l.stock === 0 ? 'Out' : `${l.stock} left`}</Badge>
                </li>
              ))}
            </ul>
          )}
          {lowStock.length > 6 && <p className="mt-3 text-center text-xs text-ink/50">+{lowStock.length - 6} more low-stock variants</p>}
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="min-w-0 overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
            <h2 className="font-serif text-xl font-normal">Recent orders</h2>
            <Link to="/admin/orders" className="inline-flex items-center gap-1 text-xs underline hover:text-sale">All orders <ArrowRight size={12} /></Link>
          </div>
          {recentOrders.length === 0 ? (
            <EmptyState icon={<ShoppingBag size={28} />} title="No orders yet" text="Orders placed from the storefront will appear here." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-[#f6f4f0]/60 text-[10px] uppercase tracking-[0.14em] text-ink/50">
                    <th className="px-5 py-2.5 font-medium">Order</th>
                    <th className="px-4 py-2.5 font-medium">Customer</th>
                    <th className="px-4 py-2.5 font-medium">Date</th>
                    <th className="px-4 py-2.5 text-right font-medium">Total</th>
                    <th className="px-4 py-2.5 font-medium">Payment</th>
                    <th className="px-5 py-2.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((o) => (
                    <tr key={o.id} className="border-t border-ink/5 hover:bg-ink/[0.02]">
                      <td className="px-5 py-3"><Link to={`/admin/orders/${o.id}`} className="font-medium hover:underline">{o.number}</Link></td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{o.customerName}</p>
                        <p className="text-xs text-ink/50">{o.customerEmail}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-ink/60">{formatDate(o.createdAt)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-medium">{money(o.total)}</td>
                      <td className="px-4 py-3"><Badge tone={paymentTone(o.paymentStatus)}>{o.paymentStatus}</Badge></td>
                      <td className="px-5 py-3"><Badge tone={orderStatusTone(o.status)}>{ORDER_STATUS_LABEL[o.status]}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="min-w-0 overflow-hidden">
          <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
            <h2 className="font-serif text-xl font-normal">Top products</h2>
            <Link to="/admin/reports" className="text-xs underline hover:text-sale">Reports</Link>
          </div>
          {topProducts.length === 0 ? (
            <p className="py-10 text-center text-sm text-ink/50">No sales data yet.</p>
          ) : (
            <ul className="divide-y divide-ink/5">
              {topProducts.map((t, i) => {
                const p = products.find((x) => x.id === t.id)
                return (
                  <li key={t.id} className="flex items-center gap-3 px-5 py-3">
                    <span className="w-4 text-xs text-ink/40">{i + 1}</span>
                    {p && <div className="h-11 w-9 shrink-0 overflow-hidden rounded-none border border-ink/10"><Visual id={p.images[0] ?? ''} className="h-full w-full" /></div>}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{t.name}</p>
                      <p className="text-xs text-ink/50">{t.qty} sold</p>
                    </div>
                    <span className="text-sm font-medium">{money(t.revenue)}</span>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}
