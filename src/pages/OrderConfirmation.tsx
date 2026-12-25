import { Link, useParams, useSearchParams } from 'react-router-dom'
import { CheckCircle2, MapPin, Clock, Package, Printer } from 'lucide-react'
import { useOrder } from '../hooks/useStore'
import { useSite } from '../hooks/useHome'
import { ORDER_STATUS_LABEL } from '../lib/db'
import { money, formatDateTime, formatDate } from '../lib/format'
import { Badge, orderStatusTone, paymentTone } from '../components/Admin/ui'
import Visual from '../components/Visual'

const ESTIMATED_DAYS: Record<string, number> = {
  pending: 1, paid: 2, packed: 3, shipped: 4, delivered: 7, cancelled: 0, refunded: 0,
}

const STATUS_STAGE: Record<string, string> = {
  pending: 'placed', paid: 'placed', packed: 'packed', shipped: 'shipped', delivered: 'delivered',
}

export default function OrderConfirmation() {
  const { id } = useParams()
  const { order, loading } = useOrder(id, useSearchParams()[0].get('t') ?? undefined)
  const site = useSite()

  if (loading) {
    return <div className="container-page py-20 text-center text-ink/60">Loading…</div>
  }

  if (!order) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="mb-4 text-3xl">{site.orderNotFoundTitle}</h1>
        <p className="mb-8 text-ink/70">{site.orderNotFoundText}</p>
        <Link to="/collections" className="btn">Continue shopping</Link>
      </div>
    )
  }

  const units = order.items.reduce((s, it) => s + it.qty, 0)
  const placed = order.timeline.find((t) => t.status === 'placed' || t.status === 'pending')
  const canReorder = order.status !== 'cancelled' && order.status !== 'refunded'
  const estimated = placed?.at
    ? new Date(new Date(placed.at).getTime() + ESTIMATED_DAYS[order.status] * 86400000)
    : null

  return (
    <div className="container-page max-w-3xl py-14">
      <div className="text-center">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-cream text-ink animate-check-in">
          <CheckCircle2 size={32} strokeWidth={2.5} />
        </div>
        <h1 className="text-3xl md:text-4xl">{site.orderThanks}</h1>
        <p className="mt-2 text-ink/70">
          Order <span className="font-semibold text-ink">{order.number}</span> placed on {formatDateTime(order.createdAt)}.
        </p>
        {site.orderDemoNote && (
          <p className="mt-1 text-sm text-ink/55">{site.orderDemoNote} A confirmation would be sent to {order.customerEmail}.</p>
        )}
        <div className="mt-4 flex justify-center gap-2 flex-wrap">
          <Badge tone={orderStatusTone(order.status as any)}>{ORDER_STATUS_LABEL[order.status]}</Badge>
          <Badge tone={paymentTone(order.paymentStatus)}>{order.paymentStatus}</Badge>
        </div>
      </div>

      <div className="mt-10 rounded-xl border border-ink/10 bg-cream p-5 sm:p-6">
        <h2 className="mb-4 text-xl">Order summary</h2>
        <ul className="divide-y divide-ink/10 border-y border-ink/10">
          {order.items.map((it, i) => (
            <li key={i} className="flex gap-3 py-3">
              <div className="h-16 w-14 shrink-0 overflow-hidden rounded border border-ink/10 bg-cream-50">
                <Visual id={it.image} className="h-full w-full object-cover" iconSize={20} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{it.name}</p>
                <p className="text-xs text-ink/55">{it.colour} · {it.size} · Qty {it.qty}</p>
              </div>
              <p className="text-sm font-medium">{money(it.unitPrice * it.qty)}</p>
            </li>
          ))}
        </ul>
        <dl className="ml-auto mt-4 max-w-xs space-y-1.5 text-sm">
          <div className="flex justify-between"><dt className="text-ink/60">Subtotal</dt><dd>{money(order.subtotal)}</dd></div>
          {order.discount > 0 && <div className="flex justify-between text-sale"><dt>Discount{order.couponCode ? ` (${order.couponCode})` : ''}</dt><dd>-{money(order.discount)}</dd></div>}
          <div className="flex justify-between"><dt className="text-ink/60">Shipping</dt><dd>{order.shipping === 0 ? 'Free' : money(order.shipping)}</dd></div>
          <div className="flex justify-between"><dt className="text-ink/60">Tax</dt><dd>{money(order.tax)}</dd></div>
          <div className="flex justify-between border-t border-ink/10 pt-2 text-base font-bold"><dt>Total</dt><dd>{money(order.total)}</dd></div>
        </dl>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div className="rounded-xl border border-ink/10 bg-cream p-5">
          <h2 className="mb-2 flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wider text-ink/55"><MapPin size={14} /> Shipping to</h2>
          <p className="text-sm font-medium">{order.address.fullName}</p>
          <p className="text-sm text-ink/70">{order.address.line1}{order.address.line2 ? `, ${order.address.line2}` : ''}</p>
          <p className="text-sm text-ink/70">{order.address.city}, {order.address.state} {order.address.pincode}</p>
          <p className="text-sm text-ink/70">{order.address.phone}</p>
        </div>
        <div className="rounded-xl border border-ink/10 bg-cream p-5">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-ink/55">Payment</h2>
          <p className="text-sm">{order.paymentMethod}</p>
          <p className="text-sm capitalize text-ink/70">{order.paymentStatus}</p>
        </div>
      </div>

      <div className="mt-8 rounded-xl border border-ink/10 bg-cream p-5 sm:p-6">
        <h2 className="mb-4 flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wider text-ink/55"><Clock size={14} /> Order tracking</h2>
        <ol className="relative space-y-6 border-l border-ink/15 pl-6">
          {[
            { status: 'placed', label: 'Order placed', at: order.createdAt, done: true },
            { status: 'paid', label: 'Payment confirmed', at: order.timeline.find((t) => t.status === 'paid')?.at ?? order.createdAt, done: order.status !== 'pending' },
            { status: 'packed', label: 'Packed & ready', at: order.timeline.find((t) => t.status === 'packed')?.at ?? null, done: ['packed', 'shipped', 'delivered'].includes(order.status) },
            { status: 'shipped', label: 'On the way', at: order.timeline.find((t) => t.status === 'shipped')?.at ?? null, done: ['shipped', 'delivered'].includes(order.status) },
            { status: 'delivered', label: 'Delivered', at: order.timeline.find((t) => t.status === 'delivered')?.at ?? null, done: order.status === 'delivered' },
          ].map((step, i) => {
            const done = step.done
            const upcoming = i === 0 ? false : !done
            return (
              <li key={step.status} className="relative flex gap-3">
                <span
                  className={cxStatus(done, upcoming)}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className={done ? 'text-sm font-medium text-ink' : 'text-sm text-ink/50'}>{step.label}</p>
                  <p className="text-xs text-ink/40">
                    {step.at ? formatDateTime(step.at) : upcoming ? 'Awaiting update' : '—'}
                  </p>
                </div>
                {done ? (
                  <span className="text-ink/20">✓</span>
                ) : upcoming ? (
                  <span className="text-ink/20">···</span>
                ) : null}
              </li>
            )
          })}
          {order.status !== 'delivered' && order.status !== 'cancelled' && order.status !== 'refunded' && estimated && (
            <li className="flex items-start gap-3">
              <span className="mt-1 h-3 w-3 rounded-full bg-ink/10 shrink-0" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-ink/50">Estimated delivery</p>
                <p className="text-xs text-ink/40">{formatDate(estimated.toISOString())}</p>
              </div>
            </li>
          )}
        </ol>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/collections" className="btn">Continue shopping</Link>
        {canReorder && (
          <button type="button" className="btn-outline" onClick={() => window.location.assign('/collections')}>
            <Package size={14} className="mr-2" aria-hidden="true" /> Order again
          </button>
        )}
        <button type="button" onClick={() => window.print()} className="btn-outline">
          <Printer size={14} className="mr-2" aria-hidden="true" /> Print order
        </button>
      </div>
    </div>
  )
}

function cxStatus(done: boolean, upcoming: boolean) {
  if (done) return 'mt-1 h-3 w-3 rounded-full bg-ink shrink-0 text-white flex items-center justify-center text-[9px] font-bold'
  if (upcoming) return 'mt-1 h-3 w-3 rounded-full border border-ink/30 shrink-0'
  return 'mt-1 h-3 w-3 rounded-full bg-ink/10 shrink-0'
}
