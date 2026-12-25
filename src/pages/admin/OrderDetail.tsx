import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Clock, MapPin, Printer, StickyNote, User } from 'lucide-react'
import { useTable } from '../../hooks/useTable'
import { db, ORDER_FLOW, ORDER_STATUS_LABEL } from '../../lib/db'
import { money, formatDateTime } from '../../lib/format'
import { Badge, Card, Confirm, btnOutline, btnPrimary, cx, orderStatusTone, paymentTone, useToast } from '../../components/Admin/ui'
import Visual from '../../components/Visual'
import type { OrderStatus } from '../../types'

const ACTION_LABEL: Record<OrderStatus, string> = {
  awaiting_payment: 'Mark awaiting payment', payment_submitted: 'Mark payment submitted', pending: 'Mark pending', confirmed: 'Mark confirmed', paid: 'Mark as paid', packed: 'Mark as packed', shipped: 'Mark as shipped',
  delivered: 'Mark as delivered', cancelled: 'Cancel order', refunded: 'Refund order',
}
const TIMELINE_LABEL: Record<string, string> = { ...ORDER_STATUS_LABEL, placed: 'Order placed' }

export default function OrderDetailPage() {
  const { id } = useParams()
  return <OrderDetail key={id ?? 'none'} id={id} />
}

function OrderDetail({ id }: { id?: string }) {
  const orders = useTable('orders')
  const order = orders.find((o) => o.id === id)
  const { toast } = useToast()
  const [notes, setNotes] = useState(order?.notes ?? '')
  const [confirm, setConfirm] = useState<OrderStatus | null>(null)

  if (!order) {
    return (
      <div className="py-16 text-center">
        <h1 className="text-2xl font-serif">Order not found</h1>
        <p className="mt-2 text-sm text-ink/60">It may have been removed, or the link is incorrect.</p>
        <Link to="/admin/orders" className={cx(btnPrimary, 'mt-5')}><ArrowLeft size={14} aria-hidden="true" /> Back to orders</Link>
      </div>
    )
  }

  const next = ORDER_FLOW[order.status] ?? []
  const units = order.items.reduce((s, it) => s + it.qty, 0)
  const savedNotes = order.notes ?? ''
  const notesDirty = notes.trim() !== savedNotes

  const runTransition = (status: OrderStatus) => {
    db.orders.transition(order.id, status)
      .then(() => toast(`Order ${order.number} marked as ${ORDER_STATUS_LABEL[status].toLowerCase()}.`))
      .catch((err) => toast(err.message, 'error'))
  }

  const onTransition = (status: OrderStatus) => {
    if (status === 'cancelled' || status === 'refunded') { setConfirm(status); return }
    runTransition(status)
  }

  const saveNotes = () => {
    const next = notes.trim()
    setNotes(next)
    db.orders.setNotes(order.id, next).then(() => toast('Notes saved.')).catch((err) => toast(err.message, 'error'))
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div className="flex items-center gap-3">
          <Link to="/admin/orders" className="rounded-none border border-ink/20 bg-white p-2 transition hover:border-ink hover:bg-ink hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none" aria-label="Back to orders"><ArrowLeft size={16} /></Link>
          <div>
            <h1 className="font-serif text-3xl font-normal leading-none sm:text-4xl">Order {order.number}</h1>
            <p className="text-sm text-ink/60">Placed {formatDateTime(order.createdAt)} · {units} item{units === 1 ? '' : 's'}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={orderStatusTone(order.status)}>{ORDER_STATUS_LABEL[order.status]}</Badge>
          <Badge tone={paymentTone(order.paymentStatus)}>{order.paymentStatus}</Badge>
          <button type="button" onClick={() => window.print()} className={btnOutline}><Printer size={14} aria-hidden="true" /> Print</button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="min-w-0 space-y-5 lg:col-span-2">
          <Card className="overflow-hidden">
            <h2 className="border-b border-ink/10 px-5 py-4 font-serif text-xl font-normal">Items</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead>
                  <tr className="bg-[#f6f4f0]/60 text-[10px] uppercase tracking-[0.14em] text-ink/50">
                    <th className="px-5 py-2.5 font-medium">Product</th>
                    <th className="px-4 py-2.5 font-medium">Variant</th>
                    <th className="px-4 py-2.5 text-center font-medium">Qty</th>
                    <th className="px-4 py-2.5 text-right font-medium">Unit price</th>
                    <th className="px-5 py-2.5 text-right font-medium">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((it, i) => (
                    <tr key={i} className="border-t border-ink/5">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-14 w-11 shrink-0 overflow-hidden rounded-none border border-ink/10 bg-[#f6f4f0]"><Visual id={it.image} className="h-full w-full" /></div>
                          <div className="min-w-0">
                            <p className="font-medium">{it.name}</p>
                            <Link to={`/admin/products/${it.productId}`} className="text-xs underline text-ink/50 hover:text-ink print:hidden">Edit product</Link>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-ink/70">{it.colour} · {it.size}</td>
                      <td className="px-4 py-3 text-center tabular-nums">{it.qty}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{money(it.unitPrice)}</td>
                      <td className="whitespace-nowrap px-5 py-3 text-right font-medium tabular-nums">{money(it.unitPrice * it.qty)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-ink/10 px-5 py-4">
              <dl className="ml-auto max-w-xs space-y-1.5 text-sm">
                <div className="flex justify-between"><dt className="text-ink/55">Subtotal</dt><dd className="tabular-nums">{money(order.subtotal)}</dd></div>
                {order.discount > 0 && <div className="flex justify-between text-sale"><dt>Discount{order.couponCode ? ` (${order.couponCode})` : ''}</dt><dd className="tabular-nums">−{money(order.discount)}</dd></div>}
                <div className="flex justify-between"><dt className="text-ink/55">Shipping</dt><dd className="tabular-nums">{order.shipping === 0 ? 'Free' : money(order.shipping)}</dd></div>
                <div className="flex justify-between"><dt className="text-ink/55">Tax</dt><dd className="tabular-nums">{money(order.tax)}</dd></div>
                <div className="flex justify-between border-t border-ink/10 pt-2 text-base font-semibold"><dt>Total</dt><dd className="tabular-nums">{money(order.total)}</dd></div>
              </dl>
            </div>
          </Card>

          <Card className="p-5 print:hidden">
            <label htmlFor="order-notes" className="mb-3 flex items-center gap-2 font-serif text-xl font-normal"><StickyNote size={16} strokeWidth={1.5} aria-hidden="true" /> Internal notes</label>
            <textarea id="order-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add a note for your team (not visible to the customer)…" className="input" />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-ink/50" aria-live="polite">{notesDirty ? 'Unsaved changes' : savedNotes ? 'All changes saved' : 'Not visible to the customer'}</p>
              <button type="button" onClick={saveNotes} disabled={!notesDirty} className={btnPrimary}>Save notes</button>
            </div>
          </Card>
        </div>

        <div className="min-w-0 space-y-5">
          <Card className="p-5 print:hidden">
            <h2 className="mb-4 font-serif text-xl font-normal">Update status</h2>
            {next.length === 0 ? (
              <p className="text-sm text-ink/55">This order is {ORDER_STATUS_LABEL[order.status].toLowerCase()} — no further actions are available.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {next.map((s) => {
                  const danger = s === 'cancelled' || s === 'refunded'
                  return (
                    <button key={s} type="button" onClick={() => onTransition(s)}
                      className={cx(
                        'rounded-none border px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none',
                        danger ? 'border-sale/40 bg-white text-sale hover:border-sale hover:bg-sale hover:text-white focus-visible:outline-sale' : 'border-ink bg-ink text-white hover:bg-white hover:text-ink focus-visible:outline-ink',
                      )}>
                      {ACTION_LABEL[s]}
                    </button>
                  )
                })}
                {(next.includes('cancelled') || next.includes('refunded')) && (
                  <p className="mt-1 text-xs text-ink/50">Cancelling or refunding restores stock and adjusts the customer's lifetime spend.</p>
                )}
              </div>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="mb-4 font-serif text-xl font-normal">Timeline</h2>
            <ol className="relative space-y-4 border-l border-ink/15 pl-4">
              {order.timeline.map((t, i) => (
                <li key={i} className="relative">
                  <span className={cx('absolute -left-[22px] top-1 flex h-3 w-3 items-center justify-center rounded-none border-2 border-white', i === order.timeline.length - 1 ? 'bg-ink' : 'bg-ink/30')} aria-hidden="true" />
                  <p className="text-sm font-medium">{TIMELINE_LABEL[t.status] ?? t.status}</p>
                  <p className="text-xs text-ink/50">{formatDateTime(t.at)}</p>
                  {t.note && <p className="mt-0.5 text-xs text-ink/70">{t.note}</p>}
                </li>
              ))}
            </ol>
          </Card>

          <Card className="p-5">
            <h2 className="mb-4 flex items-center gap-2 font-serif text-xl font-normal"><User size={16} strokeWidth={1.5} aria-hidden="true" /> Customer</h2>
            <p className="text-sm font-medium">{order.customerName}</p>
            <p className="text-sm text-ink/60">{order.customerEmail}</p>
            <p className="text-sm text-ink/60">{order.customerPhone}</p>
            {order.customerId && (
              <Link to={`/admin/customers/${order.customerId}`} className="mt-2 inline-block text-xs underline hover:text-sale print:hidden">View customer profile</Link>
            )}
            <div className="mt-4 border-t border-ink/10 pt-3 text-sm">
              <p className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink/45"><MapPin size={13} aria-hidden="true" /> Shipping address</p>
              <p>{order.address.fullName}</p>
              <p className="text-ink/70">{order.address.line1}{order.address.line2 ? `, ${order.address.line2}` : ''}</p>
              <p className="text-ink/70">{order.address.city}, {order.address.state} {order.address.pincode}</p>
              <p className="text-ink/70">{order.address.phone}</p>
            </div>
            <div className="mt-3 border-t border-ink/10 pt-3 text-sm">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink/45">Payment</p>
              <p className="mt-1">{order.paymentMethod} · <span className="capitalize">{order.paymentStatus}</span></p>
              {order.couponCode && <p className="mt-1 text-xs text-ink/60">Coupon: <span className="font-mono">{order.couponCode}</span> (−{money(order.discount)})</p>}
            </div>
            {order.notes && (
              <div className="mt-3 border-t border-ink/10 pt-3 text-sm">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink/45">Last saved note</p>
                <p className="mt-1 whitespace-pre-wrap text-ink/70">{order.notes}</p>
              </div>
            )}
          </Card>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs text-ink/40">
        {next.length > 0 ? <Clock size={13} aria-hidden="true" /> : <CheckCircle2 size={13} aria-hidden="true" />}
        Last updated {formatDateTime(order.updatedAt)}
      </div>

      <Confirm open={!!confirm} title={confirm === 'refunded' ? 'Refund order' : 'Cancel order'} danger
        message={confirm === 'refunded' ? `Refund ${order.number} for ${money(order.total)}? Stock will be restored and the customer's spend reduced.` : `Cancel ${order.number}? Stock will be restored and the customer's spend reduced.`}
        confirmLabel={confirm === 'refunded' ? 'Refund order' : 'Cancel order'}
        onConfirm={() => { if (confirm) runTransition(confirm) }}
        onClose={() => setConfirm(null)} />
    </div>
  )
}
