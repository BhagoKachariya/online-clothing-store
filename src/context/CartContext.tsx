import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from 'react'
import { CartItem, Product } from '../types'
import { useProductsState } from './ProductsAdminContext'

interface CartCtx {
  items: CartItem[]
  count: number
  subtotal: number
  promoCode: string
  setPromoCode: (code: string) => void
  add: (p: Product, qty?: number, colour?: string, size?: string) => void
  setQty: (key: string, qty: number) => void
  remove: (key: string) => void
  clear: () => void
}
const Ctx = createContext<CartCtx | null>(null)
const KEY = 'aurelia-cart'
const PROMO_KEY = 'aurelia-promo'

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] }
  })
  const [promoCode, setPromoCodeState] = useState<string>(() => {
    try { return localStorage.getItem(PROMO_KEY) || '' } catch { return '' }
  })
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(items)) } catch { /* ignore */ } }, [items])
  useEffect(() => { try { localStorage.setItem(PROMO_KEY, promoCode) } catch { /* ignore */ } }, [promoCode])
  useEffect(() => { if (items.length === 0 && promoCode) setPromoCodeState('') }, [items.length, promoCode])

  const { products, loading: productsLoading, failed: productsFailed } = useProductsState()

  // Remove cart lines for products that no longer exist (for example ids left
  // in localStorage from an older catalogue) once the live catalogue has loaded.
  useEffect(() => {
    if (productsLoading || productsFailed) return
    setItems((cur) => {
      const next = cur.filter((i) => products.some((p) => p.id === i.productId))
      return next.length === cur.length ? cur : next
    })
  }, [products, productsLoading, productsFailed])

  const setPromoCode = useCallback((code: string) => setPromoCodeState(code.trim().toUpperCase()), [])

  const value = useMemo<CartCtx>(() => ({
    items,
    count: items.reduce((s, i) => s + i.qty, 0),
    subtotal: items.reduce((s, i) => s + i.qty * (products.find((p) => p.id === i.productId)?.price ?? 0), 0),
    promoCode,
    setPromoCode,
    add: (p, qty = 1, colour = p.colours[0], size = p.sizes[2] ?? p.sizes[0]) => {
      const key = `${p.id}|${colour}|${size}`
      const cap = products.find((x) => x.id === p.id)?.stock ?? 10
      if (cap <= 0) return
      setItems((cur) => cur.some((i) => i.key === key)
        ? cur.map((i) => (i.key === key ? { ...i, qty: Math.min(i.qty + qty, cap) } : i))
        : [...cur, { key, productId: p.id, colour, size, qty: Math.min(qty, cap) }])
    },
    setQty: (key, qty) => setItems((cur) => cur.map((i) => (i.key === key ? { ...i, qty: Math.max(1, Math.min(qty, products.find((x) => x.id === i.productId)?.stock ?? 10)) } : i))),
    remove: (key) => setItems((cur) => cur.filter((i) => i.key !== key)),
    clear: () => { setItems([]); setPromoCodeState('') },
  }), [items, products, promoCode, setPromoCode])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
export const useCart = () => { const c = useContext(Ctx); if (!c) throw new Error('useCart outside provider'); return c }
