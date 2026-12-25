import { useCallback, useEffect, useState } from 'react'
import { api, onDataChange } from '../lib/api'
import type { Coupon, Order } from '../types'

let couponsRequest: Promise<Coupon[]> | null = null
onDataChange(() => { couponsRequest = null })

/** Currently valid coupon codes, used for cart / checkout discount calculations. */
export function usePublicCoupons(): Coupon[] {
  const [coupons, setCoupons] = useState<Coupon[]>([])
  useEffect(() => {
    let active = true
    couponsRequest ??= api.coupons.listPublic().then((list) => (Array.isArray(list) ? list : [])).catch((err) => {
      couponsRequest = null
      throw err
    })
    couponsRequest.then((list) => { if (active) setCoupons(list) }).catch(() => { if (active) setCoupons([]) })
    return () => { active = false }
  }, [])
  return coupons
}

/** Single order fetched from the API (used by the order confirmation page). */
export function useOrder(id?: string, accessToken?: string): { order: Order | null; loading: boolean } {
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(Boolean(id))

  useEffect(() => {
    if (!id) { setOrder(null); setLoading(false); return }
    let active = true
    setLoading(true)
    api.orders.get(id, accessToken)
      .then((o) => { if (active) { setOrder(o as Order); setLoading(false) } })
      .catch(() => { if (active) { setOrder(null); setLoading(false) } })
    return () => { active = false }
  }, [id, accessToken])

  return { order, loading }
}

/** Orders of the signed-in shopper. */
export function useMyOrders(shopperId?: string): {
  orders: Order[]
  loading: boolean
  error: string
  reload: () => void
} {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(Boolean(shopperId))
  const [error, setError] = useState('')
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    if (!shopperId) {
      setOrders([])
      setLoading(false)
      setError('')
      return
    }
    let active = true
    setLoading(true)
    setError('')
    api.orders.mine()
      .then((list) => {
        if (!active) return
        setOrders(Array.isArray(list) ? list : [])
        setLoading(false)
      })
      .catch((err) => {
        if (!active) return
        setOrders([])
        setError(err instanceof Error ? err.message : 'Could not load your orders.')
        setLoading(false)
      })
    return () => { active = false }
  }, [shopperId, nonce])

  const reload = useCallback(() => setNonce((n) => n + 1), [])
  return { orders, loading, error, reload }
}
