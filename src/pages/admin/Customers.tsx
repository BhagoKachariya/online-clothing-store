import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, Users, X } from 'lucide-react'
import { useTable } from '../../hooks/useTable'
import { money, formatDate } from '../../lib/format'
import { Badge, Card, EmptyState, PageHeader, Pagination, btnOutline, cx, inputSm } from '../../components/Admin/ui'

const PAGE_SIZE = 10

export default function Customers() {
  const customers = useTable('customers')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return [...customers]
      .filter((c) => !q || [c.name, c.email, c.phone].join(' ').toLowerCase().includes(q))
      .sort((a, b) => b.totalSpent - a.totalSpent)
  }, [customers, search])

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const shown = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)
  const clear = () => { setSearch(''); setPage(1) }

  return (
    <div>
      <PageHeader title="Customers" subtitle={`${customers.length} customers · created automatically when an order is placed`} />

      <Card className="mb-4 p-3">
        <div className="relative">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" aria-hidden="true" />
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} placeholder="Search name, email or phone…" aria-label="Search customers"
            className={cx(inputSm, 'pl-9', search && 'pr-10')} />
          {search && (
            <button type="button" onClick={clear} aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-none p-1.5 text-ink/40 transition-colors hover:bg-ink/5 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      </Card>

      <Card className="overflow-hidden">
        {shown.length === 0 ? (
          <EmptyState icon={<Users size={30} />} title={customers.length === 0 ? 'No customers yet' : 'No customers match your search'}
            text={customers.length === 0 ? 'Customer profiles appear here after the first storefront checkout.' : 'Try a different name, email or phone.'}
            action={customers.length > 0 && search ? <button type="button" onClick={clear} className={btnOutline}>Clear search</button> : undefined} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead>
                <tr className="border-b border-ink/10 bg-[#f6f4f0]/60 text-[10px] uppercase tracking-[0.14em] text-ink/50">
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 text-center font-medium">Orders</th>
                  <th className="px-4 py-3 text-right font-medium">Total spent</th>
                  <th className="px-4 py-3 font-medium">Joined</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((c) => (
                  <tr key={c.id} className="border-b border-ink/5 last:border-0 hover:bg-ink/[0.02]">
                    <td className="px-4 py-3">
                      <Link to={`/admin/customers/${c.id}`} className="font-medium hover:underline">{c.name}</Link>
                      <p className="text-xs text-ink/50">{c.email}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink/70">{c.phone || '—'}</td>
                    <td className="px-4 py-3 text-center tabular-nums">{c.orderCount}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">{money(c.totalSpent)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-ink/60">{formatDate(c.createdAt)}</td>
                    <td className="px-4 py-3">{c.blocked ? <Badge tone="red">Blocked</Badge> : <Badge tone="green">Active</Badge>}</td>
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
