import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, Search, ShoppingBag } from 'lucide-react'
import { useTable } from '../../hooks/useTable'
import { money, formatDateTime } from '../../lib/format'
import { ORDER_STATUS_LABEL } from '../../lib/db'
import { Badge, Card, EmptyState, PageHeader, Pagination, btnOutline, cx, iconBtn, inputSm, orderStatusTone, paymentTone } from '../../components/Admin/ui'
import type { OrderStatus } from '../../types'

const PAGE_SIZE = 10

export default function Orders() {
  const orders = useTable('orders')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | OrderStatus>('all')
  const [payment, setPayment] = useState<'all' | 'unpaid' | 'paid' | 'refunded'>('all')
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return [...orders]
      .filter((o) => {
        if (status !== 'all' && o.status !== status) return false
        if (payment !== 'all' && o.paymentStatus !== payment) return false
        if (q && ![o.number, o.customerName, o.customerEmail, o.customerPhone].join(' ').toLowerCase().includes(q)) return false
        return true
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }, [orders, search, status, payment])

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const shown = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  const anyFilter = search !== '' || status !== 'all' || payment !== 'all'
  const clear = () => { setSearch(''); setStatus('all'); setPayment('all'); setPage(1) }

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: orders.length }
    for (const o of orders) c[o.status] = (c[o.status] ?? 0) + 1
    return c
  }, [orders])

  return (
    <div>
      <PageHeader title="Orders" subtitle={`${orders.length} orders · ${orders.filter((o) => o.status === 'pending').length} awaiting action`} />

      <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label="Filter orders by status">
        {(['all', 'pending', 'paid', 'packed', 'shipped', 'delivered', 'cancelled', 'refunded'] as const).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={status === s}
            onClick={() => { setStatus(s); setPage(1) }}
            className={cx(
              'rounded-none border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none',
              status === s ? 'border-ink bg-ink text-white' : 'border-ink/20 bg-white hover:border-ink hover:bg-ink/5',
            )}
          >
            {s === 'all' ? 'All' : ORDER_STATUS_LABEL[s]} <span className={status === s ? 'text-white/70' : 'text-ink/40'}>{(counts[s] ?? 0)}</span>
          </button>
        ))}
      </div>

      <Card className="mb-4 p-3">
        <div className="flex flex-col gap-2 md:flex-row md:items-center">
          <div className="relative min-w-0 flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" aria-hidden="true" />
            <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} placeholder="Search order number, customer name, email or phone…" aria-label="Search orders"
              className={cx(inputSm, 'pl-9')} />
          </div>
          <select value={payment} onChange={(e) => { setPayment(e.target.value as typeof payment); setPage(1) }} aria-label="Filter by payment status" className={cx(inputSm, 'md:w-auto')}>
            <option value="all">All payments</option>
            <option value="unpaid">Unpaid</option>
            <option value="paid">Paid</option>
            <option value="refunded">Refunded</option>
          </select>
          {anyFilter && (
            <button type="button" onClick={clear} className="rounded-none px-1 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] underline underline-offset-2 transition-colors hover:text-sale focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
              Clear
            </button>
          )}
        </div>
      </Card>

      <Card className="overflow-hidden">
        {shown.length === 0 ? (
          <EmptyState icon={<ShoppingBag size={30} />} title={orders.length === 0 ? 'No orders yet' : 'No orders match these filters'}
            text={orders.length === 0 ? 'Orders placed on the storefront appear here automatically.' : 'Try a different status, payment filter or search.'}
            action={anyFilter ? <button type="button" onClick={clear} className={btnOutline}>Clear filters</button> : undefined} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-b border-ink/10 bg-[#f6f4f0]/60 text-[10px] uppercase tracking-[0.14em] text-ink/50">
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 text-center font-medium">Items</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Payment</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">View</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((o) => (
                  <tr key={o.id} className="border-b border-ink/5 last:border-0 hover:bg-ink/[0.02]">
                    <td className="px-4 py-3"><Link to={`/admin/orders/${o.id}`} className="font-medium hover:underline">{o.number}</Link></td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-ink/60">{formatDateTime(o.createdAt)}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{o.customerName}</p>
                      <p className="text-xs text-ink/50">{o.customerEmail}</p>
                    </td>
                    <td className="px-4 py-3 text-center tabular-nums">{o.items.reduce((s, it) => s + it.qty, 0)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">{money(o.total)}</td>
                    <td className="px-4 py-3">
                      <Badge tone={paymentTone(o.paymentStatus)}>{o.paymentStatus}</Badge>
                      <p className="mt-1 text-[11px] text-ink/45">{o.paymentMethod}</p>
                    </td>
                    <td className="px-4 py-3"><Badge tone={orderStatusTone(o.status)}>{ORDER_STATUS_LABEL[o.status]}</Badge></td>
                    <td className="px-4 py-3 text-right">
                      <Link to={`/admin/orders/${o.id}`} aria-label={`View order ${o.number}`} title="View order" className={cx(iconBtn, 'text-ink/60 hover:bg-ink/5 hover:text-ink')}><Eye size={16} /></Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="mt-4">
        <Pagination page={current} pages={pages} total={filtered.length} onChange={setPage} />
      </div>
    </div>
  )
}
