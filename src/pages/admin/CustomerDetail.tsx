import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Ban, CheckCircle2, MapPin, Mail, Phone, ShoppingBag } from 'lucide-react'
import { useTable } from '../../hooks/useTable'
import { db, ORDER_STATUS_LABEL } from '../../lib/db'
import { money, formatDate, formatDateTime } from '../../lib/format'
import { Badge, Card, Confirm, btnOutline, btnPrimary, cx, orderStatusTone, paymentTone, useToast } from '../../components/Admin/ui'

export default function CustomerDetailPage() {
  const { id } = useParams()
  return <CustomerDetail key={id ?? 'none'} id={id} />
}

function CustomerDetail({ id }: { id?: string }) {
  const customers = useTable('customers')
  const orders = useTable('orders')
  const customer = customers.find((c) => c.id === id)
  const { toast } = useToast()
  const [notes, setNotes] = useState(customer?.notes ?? '')
  const [confirmBlock, setConfirmBlock] = useState(false)

  if (!customer) {
    return (
      <div className="py-20 text-center">
        <h1 className="font-serif text-3xl font-normal">Customer not found</h1>
        <p className="mt-2 text-sm text-ink/60">It may have been removed, or the link is incorrect.</p>
        <Link to="/admin/customers" className={cx(btnPrimary, 'mt-5')}><ArrowLeft size={14} aria-hidden="true" /> Back to customers</Link>
      </div>
    )
  }

  const mine = orders.filter((o) => o.customerId === customer.id).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  const savedNotes = customer.notes ?? ''
  const notesDirty = notes.trim() !== savedNotes

  const saveNotes = () => {
    const next = notes.trim()
    setNotes(next)
    db.customers.update(customer.id, { notes: next }).then(() => toast('Notes saved.')).catch((err) => toast(err.message, 'error'))
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link to="/admin/customers" className="rounded-none border border-ink/20 bg-white p-2 transition hover:border-ink hover:bg-ink hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none" aria-label="Back to customers"><ArrowLeft size={16} /></Link>
          <div>
            <h1 className="font-serif text-3xl font-normal leading-none sm:text-4xl">{customer.name}</h1>
            <p className="text-sm text-ink/60">Customer since {formatDate(customer.createdAt)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {customer.blocked ? <Badge tone="red">Blocked</Badge> : <Badge tone="green">Active</Badge>}
          <button type="button" onClick={() => { if (customer.blocked) { db.customers.update(customer.id, { blocked: false }).then(() => toast('Customer unblocked.')).catch((err) => toast(err.message, 'error')) } else setConfirmBlock(true) }}
            className={cx(
              'inline-flex items-center gap-1.5 rounded-none border px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none',
              customer.blocked ? 'border-emerald-800/30 bg-white text-emerald-900 hover:bg-emerald-50 focus-visible:outline-emerald-800' : 'border-sale/40 bg-white text-sale hover:border-sale hover:bg-sale hover:text-white focus-visible:outline-sale',
            )}>
            {customer.blocked ? <><CheckCircle2 size={14} aria-hidden="true" /> Unblock</> : <><Ban size={14} aria-hidden="true" /> Block customer</>}
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="min-w-0 p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink/45">Total spent</p>
          <p className="mt-2 truncate font-serif text-3xl leading-none tabular-nums">{money(customer.totalSpent)}</p>
          <p className="mt-2 text-xs text-ink/50">Excludes cancelled &amp; refunded orders</p>
        </Card>
        <Card className="min-w-0 p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink/45">Orders</p>
          <p className="mt-2 truncate font-serif text-3xl leading-none tabular-nums">{customer.orderCount}</p>
          <p className="mt-2 text-xs text-ink/50">{mine.length} order record{mine.length === 1 ? '' : 's'} found</p>
        </Card>
        <Card className="min-w-0 p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink/45">Average order</p>
          <p className="mt-2 truncate font-serif text-3xl leading-none tabular-nums">{money(customer.orderCount ? customer.totalSpent / customer.orderCount : 0)}</p>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="min-w-0 space-y-5">
          <Card className="p-5">
            <h2 className="mb-3 font-serif text-xl font-normal">Contact</h2>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2"><Mail size={15} className="shrink-0 text-ink/40" aria-hidden="true" /> <a href={`mailto:${customer.email}`} className="break-all hover:underline">{customer.email}</a></li>
              <li className="flex items-center gap-2"><Phone size={15} className="shrink-0 text-ink/40" aria-hidden="true" /> {customer.phone || '—'}</li>
            </ul>
          </Card>
          <Card className="p-5">
            <h2 className="mb-3 flex items-center gap-2 font-serif text-xl font-normal"><MapPin size={15} strokeWidth={1.5} aria-hidden="true" /> Addresses</h2>
            {customer.addresses.length === 0 ? <p className="text-sm text-ink/50">No addresses saved.</p> : (
              <ul className="space-y-3 text-sm">
                {customer.addresses.map((a, i) => (
                  <li key={i} className="rounded-none border border-ink/10 p-3">
                    <p className="font-medium">{a.fullName}</p>
                    <p className="text-ink/65">{a.line1}{a.line2 ? `, ${a.line2}` : ''}</p>
                    <p className="text-ink/65">{a.city}, {a.state} {a.pincode}</p>
                    <p className="text-ink/65">{a.phone}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card className="p-5">
            <label htmlFor="customer-notes" className="mb-3 block font-serif text-xl font-normal">Internal notes</label>
            <textarea id="customer-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="input" placeholder="Preferences, sizing notes, support history…" />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-ink/50" aria-live="polite">{notesDirty ? 'Unsaved changes' : savedNotes ? 'All changes saved' : 'Not visible to the customer'}</p>
              <button type="button" onClick={saveNotes} disabled={!notesDirty} className={btnPrimary}>Save notes</button>
            </div>
          </Card>
        </div>

        <Card className="min-w-0 overflow-hidden lg:col-span-2">
          <h2 className="flex items-center gap-2 border-b border-ink/10 px-5 py-4 font-serif text-xl font-normal"><ShoppingBag size={16} strokeWidth={1.5} aria-hidden="true" /> Order history</h2>
          {mine.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm text-ink/50">No orders yet.</p>
              <Link to="/admin/orders" className={cx(btnOutline, 'mt-4')}>View all orders</Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="bg-[#f6f4f0]/60 text-[10px] uppercase tracking-[0.14em] text-ink/50">
                    <th className="px-5 py-2.5 font-medium">Order</th>
                    <th className="px-4 py-2.5 font-medium">Date</th>
                    <th className="px-4 py-2.5 text-right font-medium">Total</th>
                    <th className="px-4 py-2.5 font-medium">Payment</th>
                    <th className="px-5 py-2.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {mine.map((o) => (
                    <tr key={o.id} className="border-t border-ink/5 hover:bg-ink/[0.02]">
                      <td className="px-5 py-3"><Link to={`/admin/orders/${o.id}`} className="font-medium hover:underline">{o.number}</Link></td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-ink/60">{formatDateTime(o.createdAt)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">{money(o.total)}</td>
                      <td className="px-4 py-3"><Badge tone={paymentTone(o.paymentStatus)}>{o.paymentStatus}</Badge></td>
                      <td className="px-5 py-3"><Badge tone={orderStatusTone(o.status)}>{ORDER_STATUS_LABEL[o.status]}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <Confirm open={confirmBlock} title="Block customer" danger confirmLabel="Block customer"
        message={`Block ${customer.name} (${customer.email})? They can still browse, but you can use this flag to refuse future orders.`}
        onConfirm={() => { db.customers.update(customer.id, { blocked: true }).then(() => toast('Customer blocked.')).catch((err) => toast(err.message, 'error')) }}
        onClose={() => setConfirmBlock(false)} />
    </div>
  )
}
