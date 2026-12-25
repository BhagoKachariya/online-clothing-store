import { useEffect, useState } from 'react'
import { api, onDataChange } from '../lib/api'
import { db } from '../lib/db'
import type { DBShape } from '../lib/db'
import { setCurrency } from '../lib/format'

const tableApi: Record<Exclude<keyof DBShape, 'version'>, () => Promise<any>> = {
  products: () => api.products.list({ limit: 1000 }),
  collections: () => api.collections.list(),
  orders: () => api.orders.list(),
  customers: () => api.customers.list(),
  coupons: () => api.coupons.list(),
  reviews: () => api.reviews.list(),
  content: () => api.storeContent.get(),
  settings: () => api.settings.list(),
  users: () => Promise.resolve([]),
}

const defaults: Record<string, any> = {
  products: [], collections: [], orders: [], customers: [], coupons: [],
  reviews: [], users: [],
  content: { announcement: '', heroSlides: [], testimonials: [] },
  settings: {
    storeName: 'Aurelia', tagline: 'Timeless linen essentials, made for everyday ease.',
    currency: '₹', supportEmail: 'hello@aurelia.in',
    supportPhone: '+91 98765 43210', address: 'Ring Road, Surat, Gujarat 395002',
    freeShippingThreshold: 1999, shippingFee: 99, taxRate: 5, lowStockThreshold: 4,
    paymentMethods: ['UPI', 'Card', 'Net Banking', 'Cash on Delivery'],
    socialLinks: { instagram: 'https://instagram.com', facebook: 'https://facebook.com', youtube: 'https://youtube.com' },
  },
}

export function useTable<K extends Exclude<keyof DBShape, 'version'>>(table: K): DBShape[K] {
  const [data, setData] = useState<DBShape[K]>(defaults[table])

  useEffect(() => {
    const fn = tableApi[table]
    if (!fn) return
    const load = () => fn().then((result: any) => {
      if (table === 'settings' && result && typeof result === 'object' && !Array.isArray(result)) {
        const merged = {
          ...defaults.settings,
          ...result,
          socialLinks: { ...defaults.settings.socialLinks, ...(result.socialLinks ?? {}) },
        }
        setCurrency(merged.currency)
        setData(merged)
      } else if (table === 'content' && result && typeof result === 'object' && !Array.isArray(result)) {
        setData({ ...defaults.content, ...result })
      } else {
        setData(Array.isArray(result) ? result : result)
      }
    }).catch(() => setData(defaults[table]))
    load()
    return onDataChange(load)
  }, [table])

  return data
}

export function useDb(): DBShape {
  const [data, setData] = useState<DBShape>({} as DBShape)

  useEffect(() => {
    db.get().then(setData).catch(() => setData({} as DBShape))
  }, [])

  return data
}
