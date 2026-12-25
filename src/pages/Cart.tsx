import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Heart, Minus, Plus, Trash2, X } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useWishlist } from '../context/WishlistContext'
import { useProducts } from '../context/ProductsAdminContext'
import { money } from '../lib/format'
import { priceOrder } from '../lib/db'
import { useTable } from '../hooks/useTable'
import { usePublicCoupons } from '../hooks/useStore'
import Visual from '../components/Visual'

export default function Cart() {
  const { items, subtotal, setQty, remove, promoCode: applied, setPromoCode } = useCart()
  const { has, toggle } = useWishlist()
  const navigate = useNavigate()
  const products = useProducts()
  const settings = useTable('settings')
  const coupons = usePublicCoupons()
  const [promoInput, setPromoInput] = useState(applied)
  const [promoError, setPromoError] = useState('')
  const [removing, setRemoving] = useState<Set<string>>(new Set())

  const priced = useMemo(() => priceOrder(subtotal, applied, settings, coupons), [subtotal, applied, settings, coupons])

  if (!items.length) return (
    <div className="container-page py-20 text-center">
      <h1 className="mb-4 text-3xl">Your cart is empty</h1>
      <p className="mb-8 text-ink/70">Add pieces you love and check out here.</p>
      <Link to="/collections" className="btn mb-10">Continue shopping</Link>
      <div className="mx-auto max-w-[1000px]">
        <h2 className="mb-6 text-center text-3xl md:text-4xl">Best sellers</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 gap-y-10">
          {products.filter((p) => p.bestSeller).slice(0, 8).map((p) => (
            <div key={p.id} className="text-center animate-stagger">
              <Visual id={p.images[0] ?? ''} className="mx-auto mb-3 aspect-[4/5] w-32 md:w-40 object-cover" iconSize={40} />
              <Link to={`/products/${p.id}`} className="block text-sm hover:underline">{p.name}</Link>
              <p className="mt-1 text-sm font-medium">{money(p.price)}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )

  const discount = priced.discount
  const shipping = priced.shipping
  const total = priced.total
  const threshold = priced.freeShippingThreshold
  const payableSubtotal = Math.max(0, subtotal - discount)
  const progress = Math.min((payableSubtotal / Math.max(1, threshold)) * 100, 100)
  const activeError = promoError || (applied ? priced.couponError ?? '' : '')

  const applyPromo = () => {
    const code = promoInput.trim().toUpperCase()
    if (!code) return
    const res = priceOrder(subtotal, code, settings, coupons)
    if (!res.coupon) { setPromoError(res.couponError ?? 'This code is not valid.'); setPromoCode(''); return }
    setPromoCode(code)
    setPromoInput(code)
    setPromoError('')
  }

  const removePromo = () => { setPromoCode(''); setPromoInput(''); setPromoError('') }

  return (
    <div className="container-page py-12">
      <h1 className="mb-8 text-4xl md:text-5xl">Your cart</h1>
      <div className="lg:grid lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-8">
          <ul className="divide-y divide-ink/10 border-y border-ink/10">
            {items.map((i) => {
              const p = products.find((x) => x.id === i.productId)
              if (!p) return null
              const isRemoving = removing.has(i.key)
              const saved = has(p.id)
              return (
                <div key={i.key} className="border border-ink/10 rounded-xl p-4 sm:p-5 transition-all duration-300 ease-out motion-reduce:transition-none" style={{ opacity: isRemoving ? 0 : 1, transform: isRemoving ? 'scale(0.97)' : 'scale(1)' }}>
                  <div className="grid grid-cols-2 gap-4 sm:flex sm:items-center lg:flex">
                    <div className="flex flex-col items-center gap-2 sm:items-start">
                      <Link to={`/products/${p.id}`} className="w-24 h-28 sm:w-32 sm:h-36 rounded overflow-hidden border border-ink/10 shrink-0"><Visual id={p.images[0] ?? ''} className="h-full w-full object-cover" iconSize={28} /></Link>
                    </div>
                    <div className="min-w-0 flex-1 px-3 sm:px-4">
                      <Link to={`/products/${p.id}`} className="block text-sm font-medium leading-tight hover:underline">{p.name}</Link>
                      <p className="mt-1 text-xs text-ink/60">{i.colour} Â· Size {i.size}</p>
                      <p className="mt-1 text-sm font-medium">{money(p.price)}</p>
                    </div>
                    <div className="col-span-2 sm:col-span-auto flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 px-3 sm:px-4 mt-4 sm:mt-0">
                      <div className="flex items-center border border-ink/40 rounded-md w-full sm:w-auto">
                        <button type="button" className="p-2.5 text-ink hover:bg-ink/5 disabled:opacity-30" aria-label={`Decrease quantity of ${p.name}`} onClick={() => setQty(i.key, i.qty - 1)} disabled={i.qty <= 1}><Minus size={14} /></button>
                        <span className="w-7 text-center text-sm font-medium">{i.qty}</span>
                        <button type="button" className="p-2.5 text-ink hover:bg-ink/5 disabled:opacity-30" aria-label={`Increase quantity of ${p.name}`} onClick={() => setQty(i.key, i.qty + 1)} disabled={i.qty >= (p.stock ?? 10)}><Plus size={14} /></button>
                        {i.qty >= (p.stock ?? 10) && i.qty > 0 && <span className="ml-2 text-[10px] text-sale">Max stock</span>}
                      </div>
                      <span className="text-sm font-medium text-right w-full sm:text-right sm:ml-2">{money(p.price * i.qty)}</span>
                      <div className="flex gap-2 sm:ml-2 w-full sm:w-auto justify-end mt-3 sm:mt-0">
                        <button
                          type="button"
                          aria-label={saved ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`}
                          aria-pressed={saved}
                          title={saved ? 'Saved to wishlist' : 'Save to wishlist'}
                          onClick={() => toggle(p.id)}
                          className="p-2 transition hover:text-sale focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none"
                        >
                          <Heart size={16} fill={saved ? '#c8102e' : 'none'} color={saved ? '#c8102e' : 'currentColor'} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove ${p.name} from cart`}
                          onClick={() => { setRemoving((prev) => new Set([...prev, i.key])); setTimeout(() => { remove(i.key); setRemoving((prev) => { const next = new Set(prev); next.delete(i.key); return next }) }, 300) }}
                          className="p-2 transition hover:text-sale focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </ul>
        </div>
        <div className="mt-8 sm:mt-0 lg:col-span-4 sticky top-24 sm:sticky">
          <div className="space-y-5">
            <div className="border border-ink/10 rounded-xl p-5 sm:p-6 bg-cream/40">
              <div className="flex justify-between text-sm"><span className="text-ink/60">Subtotal</span><span className="font-semibold">{money(subtotal)}</span></div>
              {discount > 0 && <div className="flex justify-between text-xs text-sale mt-1"><span>Discount ({priced.coupon?.code ?? applied})</span><span>âˆ’{money(discount)}</span></div>}
              <div className="flex justify-between text-sm mt-2"><span className="text-ink/60">Shipping</span><span className="font-semibold">{shipping === 0 ? 'Free' : `+${money(shipping)}`}</span></div>
              <div className="flex justify-between text-sm mt-2"><span className="text-ink/60">Tax ({settings.taxRate}%)</span><span className="font-semibold">{money(priced.tax)}</span></div>
              <div className="flex justify-between text-base font-bold mt-2 border-t border-ink/10 pt-3"><span>Total</span><span>{money(total)}</span></div>
              <p className="mt-3 text-xs text-ink/60">{payableSubtotal >= threshold ? 'Free shipping applied.' : `Add ${money(threshold - payableSubtotal)} more for free shipping.`}</p>
            </div>
            <div className="mt-2 sm:mt-0">
              {applied && priced.coupon ? (
                <div className="flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">
                  <span>Code <span className="font-semibold">{applied}</span> applied</span>
                  <button type="button" onClick={removePromo} aria-label={`Remove promo code ${applied}`} className="rounded p-0.5 hover:bg-emerald-100"><X size={15} /></button>
                </div>
              ) : (
                <div className="flex w-full items-center gap-2">
                  <input
                    value={promoInput}
                    onChange={(e) => { setPromoInput(e.target.value); setPromoError('') }}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyPromo() } }}
                    className="input flex-1"
                    placeholder="Promo code (e.g. WELCOME10)"
                    aria-label="Promo code"
                    aria-invalid={!!activeError}
                  />
                  <button type="button" className="px-4 py-3 text-sm border border-ink text-ink hover:bg-ink hover:text-white transition whitespace-nowrap motion-reduce:transition-none" onClick={applyPromo}>Apply</button>
                </div>
              )}
              {activeError && <p className="mt-1 text-xs text-sale" role="alert">{activeError}</p>}
            </div>
            <div className="mt-4 sm:mt-6">
              <span className="block text-xs text-ink/60 mb-2">Free shipping progress</span>
              <div className="w-full h-1.5 bg-ink/10 rounded overflow-hidden mb-2">
                <div className="h-full bg-ink rounded transition-all duration-500 ease-out motion-reduce:transition-none" style={{ width: `${progress}%` }} />
              </div>
              <p className="text-xs text-ink/60">{progress >= 100 ? 'Free shipping unlocked!' : `${Math.round(progress)}% to free shipping`}</p>
            </div>
            <button type="button" className="btn w-full mb-3" onClick={() => navigate('/checkout')}>Proceed to checkout</button>
            <Link to="/collections" className="block text-sm underline text-center">Continue shopping</Link>
          </div>
        </div>
      </div>
    </div>
  )
}

