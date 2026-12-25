import { useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Minus, Plus, ShoppingBag, X, Trash2 } from 'lucide-react'
import { useCart } from '../../context/CartContext'
import { money } from '../../lib/format'
import { useProducts } from '../../context/ProductsAdminContext'
import { useTable } from '../../hooks/useTable'
import { usePublicCoupons } from '../../hooks/useStore'
import { priceOrder } from '../../lib/db'
import Visual from '../Visual'
import { Portal, useDialog } from '../Overlay/Overlay'

interface Props { open: boolean; onClose: () => void }

export default function MiniCartDrawer({ open, onClose }: Props) {
  const { items, subtotal, setQty, remove, promoCode } = useCart()
  const navigate = useNavigate()
  const products = useProducts()
  const settings = useTable('settings')
  const coupons = usePublicCoupons()
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  useDialog(open, onClose, panelRef, closeRef)

  const priced = priceOrder(subtotal, promoCode, settings, coupons)
  const shipping = priced.shipping
  const total = priced.total

  return (
    <Portal>
      <div
        className={`fixed inset-0 z-[70] bg-black/40 backdrop-blur-sm transition-opacity duration-300 motion-reduce:transition-none ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        aria-hidden={!open}
        tabIndex={-1}
        className={`fixed right-0 top-0 z-[80] flex h-full w-full flex-col bg-cream shadow-2xl transition-[transform,visibility] duration-300 ease-out motion-reduce:transition-none md:w-[440px] ${open ? 'visible translate-x-0' : 'invisible pointer-events-none translate-x-full'}`}
      >
        <div className="flex h-14 items-center justify-between border-b border-ink/10 px-5">
          <span className="font-serif text-xl tracking-[0.2em]">Your cart</span>
          <button
            ref={closeRef}
            type="button"
            aria-label="Close cart"
            className="rounded-full p-2 transition hover:bg-ink/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none"
            onClick={onClose}
          >
            <X size={22} />
          </button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {items.length === 0 ? (
            <div className="py-10 text-center text-ink/60">
              <ShoppingBag size={32} className="mx-auto mb-3 opacity-50" />
              <p>Your cart is empty.</p>
              <Link to="/collections" onClick={onClose} className="mt-4 inline-block text-sm underline">Continue shopping</Link>
            </div>
          ) : (
            <>
              {items.map((i, idx) => {
                const p = products.find((x) => x.id === i.productId)
                if (!p) return null
                return (
                  <div
                    key={i.key}
                    style={{ transitionDelay: open ? `${Math.min(idx * 40, 200)}ms` : '0ms' }}
                    className={`group flex gap-4 transition-all duration-300 ease-out motion-reduce:transition-none ${open ? 'translate-x-0 opacity-100' : 'translate-x-4 opacity-0'}`}
                  >
                    <Link to={`/products/${p.id}`} onClick={onClose} className="h-24 w-20 shrink-0 overflow-hidden rounded border border-ink/10">
                      <Visual id={p.images[0]} className="h-full w-full object-cover" iconSize={24} />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <Link to={`/products/${p.id}`} onClick={onClose} className="block text-sm font-medium leading-tight group-hover:underline">{p.name}</Link>
                        <p className="mt-1 text-xs text-ink/60">{i.colour} Â· Size {i.size}</p>
                        <p className="mt-1 text-sm font-medium">{money(p.price)}</p>
                      </div>
                      <div className="mt-2 flex items-end gap-2">
                        <div className="flex items-center border border-ink/40">
                          <button type="button" className="p-2 text-ink transition hover:bg-ink/10 disabled:opacity-30 motion-reduce:transition-none" aria-label="Decrease quantity" onClick={() => setQty(i.key, i.qty - 1)} disabled={i.qty <= 1}><Minus size={14} /></button>
                          <span className="w-6 text-center text-xs font-medium">{i.qty}</span>
                          <button type="button" className="p-2 text-ink transition hover:bg-ink/10 disabled:opacity-30 motion-reduce:transition-none" aria-label="Increase quantity" onClick={() => setQty(i.key, i.qty + 1)} disabled={i.qty >= (p.stock ?? 10)}><Plus size={14} /></button>
                          {i.qty >= (p.stock ?? 10) && i.qty > 0 && <span className="ml-1 text-[10px] text-sale">Max stock</span>}
                        </div>
                        <button type="button" aria-label={`Remove ${p.name}`} onClick={() => remove(i.key)} className="p-2 transition hover:text-sale motion-reduce:transition-none"><Trash2 size={16} /></button>
                      </div>
                    </div>
                    <span className="min-w-[70px] text-right text-sm font-medium">{money(p.price * i.qty)}</span>
                  </div>
                )
              })}
              <div className="space-y-2 border-t border-ink/10 pt-4">
                <div className="flex justify-between text-sm"><span className="text-ink/60">Subtotal</span><span className="font-medium">{money(subtotal)}</span></div>
                {priced.discount > 0 && <div className="flex justify-between text-sm text-sale"><span>Discount{priced.coupon ? ` (${priced.coupon.code})` : ''}</span><span>-{money(priced.discount)}</span></div>}
                <div className="flex justify-between text-sm"><span className="text-ink/60">Shipping</span><span className="font-medium">{shipping === 0 ? 'Free' : `+${money(shipping)}`}</span></div>
                <div className="flex justify-between text-sm"><span className="text-ink/60">Tax ({settings.taxRate}%)</span><span className="font-medium">{money(priced.tax)}</span></div>
                <div className="flex justify-between text-base font-semibold"><span>Total</span><span>{money(total)}</span></div>
              </div>
              {shipping > 0 && <p className="mt-2 text-center text-xs text-ink/60">Add {money(priced.freeShippingThreshold - (subtotal - priced.discount))} more for free shipping.</p>}
              <button type="button" className="btn mt-4 w-full" onClick={() => { onClose(); navigate('/checkout') }}>Check out</button>
              <p className="mt-3 text-center text-xs text-ink/60"><Link to="/cart" onClick={onClose} className="underline">View full cart</Link></p>
            </>
          )}
        </div>
      </div>
    </Portal>
  )
}

