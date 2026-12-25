import { FormEvent, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Lock, ShieldCheck, Ticket, X } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useCustomerAuth } from '../context/CustomerAuthContext'
import { useProducts } from '../context/ProductsAdminContext'
import { useTable } from '../hooks/useTable'
import { usePublicCoupons } from '../hooks/useStore'
import { useSite } from '../hooks/useHome'
import { db, priceOrder } from '../lib/db'
import { money } from '../lib/format'
import { Modal, useToast } from '../components/Admin/ui'
import Visual from '../components/Visual'

type FieldKey = 'email' | 'fullName' | 'phone' | 'line1' | 'city' | 'state' | 'pincode' | 'payment'
const FIELD_ORDER: FieldKey[] = ['email', 'fullName', 'phone', 'line1', 'city', 'state', 'pincode', 'payment']
const FIELD_IDS: Record<Exclude<FieldKey, 'payment'>, string> = {
  email: 'co-email', fullName: 'co-name', phone: 'co-phone', line1: 'co-line1', city: 'co-city', state: 'co-state', pincode: 'co-pincode',
}

export default function Checkout() {
  const { items, subtotal, clear, promoCode: appliedCode, setPromoCode } = useCart()
  const { user: shopper } = useCustomerAuth()
  const products = useProducts()
  const settings = useTable('settings')
  const site = useSite()
  const coupons = usePublicCoupons()
  const navigate = useNavigate()
  const { toast } = useToast()
  const states = site.checkoutStates ?? []
  const defaultState = site.defaultState || states[0] || ''

  const [form, setForm] = useState({
    email: shopper?.email ?? '', fullName: shopper?.name ?? '', phone: shopper?.phone ?? '', line1: '', line2: '', city: '', state: '', pincode: '',
  })
  const [paymentMethod, setPaymentMethod] = useState(settings.paymentMethods[0] ?? '')
  const [couponInput, setCouponInput] = useState(appliedCode)
  const [couponError, setCouponError] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [orderError, setOrderError] = useState('')
  const [paymentOpen, setPaymentOpen] = useState(false)

  useEffect(() => {
    if (!form.state && defaultState) setForm((f) => (f.state ? f : { ...f, state: defaultState }))
  }, [defaultState, form.state])

  useEffect(() => {
    if (settings.paymentMethods.length && !settings.paymentMethods.includes(paymentMethod)) {
      setPaymentMethod(settings.paymentMethods[0])
    }
  }, [settings.paymentMethods, paymentMethod])

  const priced = useMemo(() => priceOrder(subtotal, appliedCode, settings, coupons), [subtotal, appliedCode, settings, coupons])

  const lines = items.map((i) => ({ item: i, product: products.find((p) => p.id === i.productId) })).filter((l) => l.product)

  const set = (k: keyof typeof form, v: string) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: '' })) }

  const applyCoupon = () => {
    const code = couponInput.trim().toUpperCase()
    if (!code) return
    const res = priceOrder(subtotal, code, settings, coupons)
    if (!res.coupon) { setCouponError(res.couponError ?? 'This code is not valid.'); setPromoCode(''); return }
    setPromoCode(code)
    setCouponInput(code)
    setCouponError('')
    toast(`Coupon ${code} applied.`)
  }

  const removeCoupon = () => { setPromoCode(''); setCouponInput(''); setCouponError('') }

  const validate = () => {
    const er: Record<string, string> = {}
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) er.email = 'Enter a valid email address.'
    if (form.fullName.trim().length < 2) er.fullName = 'Enter your full name.'
    if (!/^[0-9+\-\s]{10,15}$/.test(form.phone.trim())) er.phone = 'Enter a valid phone number.'
    if (form.line1.trim().length < 4) er.line1 = 'Enter your street address.'
    if (form.city.trim().length < 2) er.city = 'Enter your city.'
    if (!form.state) er.state = 'Select a state.'
    if (!/^\d{6}$/.test(form.pincode.trim())) er.pincode = 'Enter a 6-digit PIN code.'
    if (!paymentMethod) er.payment = 'Choose a payment method.'
    setErrors(er)
    const first = FIELD_ORDER.find((k) => er[k])
    if (first) {
      if (first === 'payment') document.querySelector<HTMLInputElement>('input[name="payment"]')?.focus()
      else document.getElementById(FIELD_IDS[first])?.focus()
    }
    return Object.keys(er).length === 0
  }

  const placeOrder = async (e: FormEvent) => {
    e.preventDefault()
    setOrderError('')
    if (!validate()) return
    if (!lines.length) {
      setOrderError('Some items in your cart are no longer available. Please review your cart and try again.')
      return
    }
    setPaymentOpen(true)
  }

  const confirmOrder = async () => {
    setOrderError('')
    try {
      const res = await db.orders.createFromCheckout({
        items: lines.map(({ item: i }) => ({ productId: i.productId, colour: i.colour, size: i.size, qty: i.qty })),
        address: {
          fullName: form.fullName.trim(), phone: form.phone.trim(), line1: form.line1.trim(),
          line2: form.line2.trim() || undefined, city: form.city.trim(), state: form.state, pincode: form.pincode.trim(),
        },
        email: form.email.trim(),
        paymentMethod,
        couponCode: priced.coupon ? appliedCode : undefined,
      })
      clear()
      setPaymentOpen(false)
      navigate(`/order/${res.orderId}?t=${res.accessToken}`, { replace: true })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not place your order. Please try again.'
      setOrderError(msg)
      toast(msg, 'error')
    }
  }

  if (!items.length) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="mb-4 text-3xl">Your cart is empty</h1>
        <p className="mb-8 text-ink/70">Add a few pieces before checking out.</p>
        <Link to="/collections" className="btn">Continue shopping</Link>
      </div>
    )
  }

  const errId = (k: string) => `co-${k}-error`
  const inputCls = (k: string) => `input ${errors[k] ? '!border-sale' : ''}`
  const a11y = (k: string) => ({ 'aria-invalid': !!errors[k], 'aria-describedby': errors[k] ? errId(k) : undefined })
  const err = (k: string) => errors[k] ? <p id={errId(k)} className="mt-1 text-xs text-sale" role="alert">{errors[k]}</p> : null

  return (
    <div className="container-page py-10">
      <Link to="/cart" className="mb-6 inline-flex items-center gap-1.5 text-sm text-ink/60 hover:text-ink"><ArrowLeft size={15} /> Back to cart</Link>
      <h1 className="mb-8 text-4xl md:text-5xl">Checkout</h1>

      <form onSubmit={placeOrder} noValidate className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-xl border border-ink/10 bg-cream p-5 sm:p-6">
            <h2 className="mb-4 text-xl">1. Contact</h2>
            <div>
              <label htmlFor="co-email" className="mb-1 block text-sm">Email address</label>
              <input id="co-email" type="email" autoComplete="email" className={inputCls('email')} value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="you@example.com" {...a11y('email')} />
              {err('email')}
              <p className="mt-1 text-xs text-ink/50">Order confirmation and updates are sent here.</p>
            </div>
          </section>

          <section className="rounded-xl border border-ink/10 bg-cream p-5 sm:p-6">
            <h2 className="mb-4 text-xl">2. Shipping address</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="co-name" className="mb-1 block text-sm">Full name</label>
                <input id="co-name" autoComplete="name" className={inputCls('fullName')} value={form.fullName} onChange={(e) => set('fullName', e.target.value)} {...a11y('fullName')} />
                {err('fullName')}
              </div>
              <div>
                <label htmlFor="co-phone" className="mb-1 block text-sm">Phone number</label>
                <input id="co-phone" type="tel" autoComplete="tel" className={inputCls('phone')} value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="98765 43210" {...a11y('phone')} />
                {err('phone')}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="co-line1" className="mb-1 block text-sm">Address line 1</label>
                <input id="co-line1" autoComplete="address-line1" className={inputCls('line1')} value={form.line1} onChange={(e) => set('line1', e.target.value)} placeholder="House / flat, street" {...a11y('line1')} />
                {err('line1')}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="co-line2" className="mb-1 block text-sm">Address line 2 <span className="text-ink/40">(optional)</span></label>
                <input id="co-line2" autoComplete="address-line2" className="input" value={form.line2} onChange={(e) => set('line2', e.target.value)} placeholder="Landmark, area" />
              </div>
              <div>
                <label htmlFor="co-city" className="mb-1 block text-sm">City</label>
                <input id="co-city" autoComplete="address-level2" className={inputCls('city')} value={form.city} onChange={(e) => set('city', e.target.value)} {...a11y('city')} />
                {err('city')}
              </div>
              <div>
                <label htmlFor="co-state" className="mb-1 block text-sm">State</label>
                <select id="co-state" autoComplete="address-level1" className={inputCls('state')} value={form.state} onChange={(e) => set('state', e.target.value)} {...a11y('state')}>
                  {states.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                {err('state')}
              </div>
              <div>
                <label htmlFor="co-pincode" className="mb-1 block text-sm">PIN code</label>
                <input id="co-pincode" inputMode="numeric" maxLength={6} autoComplete="postal-code" className={inputCls('pincode')} value={form.pincode} onChange={(e) => set('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))} {...a11y('pincode')} />
                {err('pincode')}
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-ink/10 bg-cream p-5 sm:p-6">
            <h2 className="mb-4 text-xl">3. Payment</h2>
            <div className="space-y-2">
              {settings.paymentMethods.map((m) => (
                <label key={m} className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm transition motion-reduce:transition-none ${paymentMethod === m ? 'border-ink bg-ink/[0.03]' : 'border-ink/15 hover:border-ink/30'}`}>
                  <span className="flex items-center gap-3">
                    <input type="radio" name="payment" checked={paymentMethod === m} onChange={() => setPaymentMethod(m)} />
                    <span>{m}</span>
                  </span>
                  {m === 'Cash on Delivery' && <span className="text-xs text-ink/50">Pay when it arrives</span>}
                </label>
              ))}
            </div>
            {errors.payment && <p className="mt-2 text-xs text-sale" role="alert">{errors.payment}</p>}
            {site.checkoutDemoNote && <p className="mt-3 text-xs text-ink/50"><Lock size={12} className="mr-1 inline" /> {site.checkoutDemoNote}</p>}
          </section>
        </div>

        <aside className="lg:col-span-5">
          <div className="rounded-xl border border-ink/10 bg-cream p-5 sm:p-6 lg:sticky lg:top-24">
            <h2 className="mb-4 text-xl">Order summary</h2>
            <ul className="mb-4 divide-y divide-ink/10 border-y border-ink/10">
              {lines.map(({ item, product }) => product && (
                <li key={item.key} className="flex gap-3 py-3">
                  <div className="h-16 w-14 shrink-0 overflow-hidden rounded border border-ink/10"><Visual id={product.images[0] ?? ''} className="h-full w-full" /></div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{product.name}</p>
                    <p className="text-xs text-ink/55">{item.colour} · {item.size} · Qty {item.qty}</p>
                  </div>
                  <p className="text-sm font-medium">{money(product.price * item.qty)}</p>
                </li>
              ))}
            </ul>

            <div className="mb-4">
              {appliedCode && priced.coupon ? (
                <div className="flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                  <span className="inline-flex items-center gap-1.5"><Ticket size={14} /> {appliedCode} applied</span>
                  <button type="button" onClick={removeCoupon} aria-label={`Remove coupon ${appliedCode}`} className="rounded p-0.5 hover:bg-emerald-100"><X size={14} /></button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    value={couponInput}
                    onChange={(e) => { setCouponInput(e.target.value); setCouponError('') }}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyCoupon() } }}
                    className={`input flex-1 !py-2.5 ${couponError || priced.couponError ? '!border-sale' : ''}`}
                    placeholder="Coupon code (e.g. WELCOME10)"
                    aria-label="Coupon code"
                    aria-invalid={!!(couponError || priced.couponError)}
                  />
                  <button type="button" onClick={applyCoupon} className="shrink-0 rounded-md border border-ink px-4 py-2 text-sm transition hover:bg-ink hover:text-white motion-reduce:transition-none">Apply</button>
                </div>
              )}
              {(couponError || (appliedCode && priced.couponError)) && <p className="mt-1.5 text-xs text-sale" role="alert">{couponError || priced.couponError}</p>}
            </div>

            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-ink/60">Subtotal</dt><dd className="font-medium">{money(priced.subtotal)}</dd></div>
              {priced.discount > 0 && <div className="flex justify-between text-sale"><dt>Discount{priced.coupon ? ` (${priced.coupon.code})` : ''}</dt><dd>−{money(priced.discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-ink/60">Shipping</dt><dd className="font-medium">{priced.shipping === 0 ? 'Free' : money(priced.shipping)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink/60">Tax ({settings.taxRate}%)</dt><dd className="font-medium">{money(priced.tax)}</dd></div>
              <div className="flex justify-between border-t border-ink/10 pt-3 text-base font-bold"><dt>Total</dt><dd>{money(priced.total)}</dd></div>
            </dl>
            {priced.shipping > 0 && <p className="mt-2 text-xs text-ink/55">Add {money(priced.freeShippingThreshold - (priced.subtotal - priced.discount))} more to unlock free shipping.</p>}

            {orderError && <p role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{orderError}</p>}

            <button type="submit" className="btn mt-5 w-full">Place order · {money(priced.total)}</button>
            {site.secureCheckoutNote && <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-ink/50"><ShieldCheck size={13} /> {site.secureCheckoutNote}</p>}
          </div>
        </aside>
      </form>
      <Modal open={paymentOpen} onClose={() => setPaymentOpen(false)} title={`Pay with ${paymentMethod}`}>
        <div className="space-y-4">
          {paymentMethod === 'UPI' && (
            <div className="space-y-3">
              {settings.qrImage && <div className="mx-auto h-40 w-40 overflow-hidden rounded border border-ink/10 bg-cream-200"><Visual id={settings.qrImage} className="h-full w-full" iconSize={64} /></div>}
              {settings.upiId && <p className="text-center text-sm">UPI ID: <span className="font-medium">{settings.upiId}</span></p>}
              <p className="text-xs text-ink/60">Scan the QR or pay to the UPI ID, then confirm below.</p>
            </div>
          )}
          {paymentMethod === 'Card' && (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-sm">Card number</label>
                <input className="input" placeholder="1234 5678 9012 3456" />
              </div>
              <div>
                <label className="mb-1 block text-sm">Name on card</label>
                <input className="input" placeholder="Cardholder name" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm">Expiry</label>
                  <input className="input" placeholder="MM/YY" />
                </div>
                <div>
                  <label className="mb-1 block text-sm">CVV</label>
                  <input className="input" placeholder="123" />
                </div>
              </div>
            </div>
          )}
          {paymentMethod === 'Net Banking' && (
            <div className="space-y-3">
              <p className="text-sm text-ink/60">Pay to the admin UPI ID:</p>
              {settings.upiId && <p className="text-center text-lg font-medium">{settings.upiId}</p>}
              {settings.qrImage && <div className="mx-auto h-40 w-40 overflow-hidden rounded border border-ink/10 bg-cream-200"><Visual id={settings.qrImage} className="h-full w-full" iconSize={64} /></div>}
            </div>
          )}
          {paymentMethod === 'Wallet' && <p className="text-sm text-ink/60">Complete the payment in your wallet app, then confirm.</p>}
          {paymentMethod === 'Cash on Delivery' && <p className="text-sm text-ink/60">Pay in cash when your order arrives.</p>}
          {orderError && <p role="alert" className="text-xs text-sale">{orderError}</p>}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setPaymentOpen(false)} className="btn-outline">Cancel</button>
          <button type="button" onClick={confirmOrder} className="btn">Confirm payment · {money(priced.total)}</button>
        </div>
      </Modal>
    </div>
)
}
