import type {
  Product, Collection, Order, OrderStatus, Address, Customer, Coupon, Review,
  StoreContent, StoreSettings, AdminUser, TimelineEntry,
} from '../types'
import { api } from './api'
import { money } from './format'

export interface DBShape {
  version: number
  products: Product[]
  collections: Collection[]
  orders: Order[]
  customers: Customer[]
  coupons: Coupon[]
  reviews: Review[]
  content: StoreContent
  settings: StoreSettings
  users: AdminUser[]
}

const VERSION = 3

export const ORDER_FLOW: Record<OrderStatus, OrderStatus[]> = {
  awaiting_payment: ['payment_submitted', 'cancelled'],
  payment_submitted: ['paid', 'awaiting_payment', 'cancelled'],
  pending: ['confirmed', 'cancelled'],
  confirmed: ['packed', 'cancelled', 'refunded'],
  paid: ['packed', 'cancelled', 'refunded'],
  packed: ['shipped', 'cancelled', 'refunded'],
  shipped: ['delivered', 'refunded'],
  delivered: ['refunded'],
  cancelled: [],
  refunded: [],
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  awaiting_payment: 'Awaiting payment', payment_submitted: 'Payment under verification', pending: 'Placed', confirmed: 'Confirmed', paid: 'Paid', packed: 'Packed', shipped: 'Shipped',
  delivered: 'Delivered', cancelled: 'Cancelled', refunded: 'Refunded',
}

export function priceOrder(subtotal: number, couponCode?: string, settings?: Partial<StoreSettings>, coupons?: Coupon[]) {
  const taxRate = Number(settings?.taxRate ?? 5)
  const shippingFee = Number(settings?.shippingFee ?? 99)
  const freeShippingThreshold = Number(settings?.freeShippingThreshold ?? 1999)
  let discount = 0
  let coupon: Coupon | undefined
  let couponError: string | undefined
  const code = couponCode?.trim().toUpperCase()
  if (code && coupons) {
    const found = coupons.find((c) => c.code.toUpperCase() === code)
    if (!found) couponError = 'This code is not valid.'
    else {
      const check = couponCheck(found, subtotal)
      if (check.ok) { discount = check.discount; coupon = found } else couponError = check.error
    }
  }
  const shipping = subtotal - discount >= freeShippingThreshold ? 0 : shippingFee
  const tax = Math.round((subtotal - discount) * taxRate / 100)
  const total = Math.max(0, subtotal - discount + shipping + tax)
  return { subtotal, discount, coupon, couponError, shipping, tax, total, freeShippingThreshold }
}

export function normalizeProduct(p: Product): Product {
  const variants = p.variants
  if (variants && variants.length) {
    const clean = variants.map((v) => ({ ...v, stock: Math.max(0, Math.floor(Number(v.stock) || 0)) }))
    const stock = clean.reduce((s, v) => s + v.stock, 0)
    const colours = Array.from(new Set(clean.map((v) => v.colour).filter(Boolean)))
    const sizes = Array.from(new Set(clean.map((v) => v.size).filter(Boolean)))
    return { ...p, variants: clean, stock, colours, sizes, inStock: stock > 0 }
  }
  const stock = Math.max(0, Math.floor(Number(p.stock) || 0))
  return { ...p, stock, inStock: p.inStock && stock > 0 ? true : stock > 0 }
}

export function couponCheck(c: Coupon, subtotal: number, now = new Date()): { ok: true; discount: number } | { ok: false; error: string } {
  if (c.active === false) return { ok: false, error: 'This code is not active.' }
  if (c.startsAt && now < new Date(c.startsAt)) return { ok: false, error: 'This code is not active yet.' }
  if (c.expiresAt) {
    const end = new Date(c.expiresAt)
    end.setHours(23, 59, 59, 999)
    if (now > end) return { ok: false, error: 'This code has expired.' }
  }
  if (c.usageLimit && c.usageLimit > 0 && c.used >= c.usageLimit) return { ok: false, error: 'This code has reached its usage limit.' }
  if (subtotal < (c.minSpend ?? 0)) return { ok: false, error: `Minimum order value for this code is ${money(c.minSpend ?? 0)}.` }
  const discount = c.type === 'percent' ? Math.round((subtotal * c.value) / 100) : Math.min(c.value, subtotal)
  return { ok: true, discount }
}

export const db = {
  get: async (): Promise<DBShape> => {
    const [products, collections, orders, customers, coupons, reviews, settings] = await Promise.all([
      api.products.list(),
      api.collections.list(),
      api.orders.list(),
      api.customers.list(),
      api.coupons.list(),
      api.reviews.list(),
      api.settings.list(),
    ])
    return {
      version: VERSION,
      products: products ?? [],
      collections: collections ?? [],
      orders: orders ?? [],
      customers: customers ?? [],
      coupons: coupons ?? [],
      reviews: reviews ?? [],
      content: { announcement: '', heroSlides: [], testimonials: [] },
      settings: settings ?? {},
      users: [],
    }
  },

  subscribe(fn: () => void) {
    return () => { }
  },

  reset() { },

  products: {
    list: async (params?: { status?: string; collection?: string; search?: string; limit?: number }) => {
      return api.products.list(params)
    },
    create: async (input: Omit<Product, 'id'>): Promise<Product> => {
      const created = await api.products.create(input)
      return normalizeProduct(created)
    },
    update: async (id: string, patch: Partial<Product>) => {
      await api.products.update(id, patch)
    },
    remove: async (ids: string | string[]) => {
      await api.products.remove(ids)
    },
    duplicate: async (id: string): Promise<Product | null> => {
      const products = await api.products.list()
      const src = (products as Product[]).find((p) => p.id === id)
      if (!src) return null
      const { id: _id, ...copy } = src
      copy.name = src.name + ' (Copy)'
      copy.status = 'draft'
      copy.sku = ''
      return api.products.create(copy as Omit<Product, 'id'>)
    },
    bulkStatus: async (ids: string[], status: Product['status']) => {
      for (const id of ids) await api.products.update(id, { status })
    },
  },

  collections: {
    create: async (input: Omit<Collection, 'id'> & { id?: string }): Promise<Collection> => {
      return api.collections.create(input)
    },
    update: async (id: string, patch: Partial<Collection>) => {
      await api.collections.update(id, patch)
    },
    remove: async (id: string) => {
      await api.collections.remove(id)
    },
    move: async (id: string, dir: -1 | 1) => {
      const collections = await api.collections.list()
      const sorted = [...(collections as Collection[])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      const i = sorted.findIndex((c) => c.id === id)
      const j = i + dir
      if (i < 0 || j < 0 || j >= sorted.length) return
      ;[sorted[i], sorted[j]] = [sorted[j], sorted[i]]
      const updates = sorted.map((c, idx) => api.collections.update(c.id, { order: idx }))
      await Promise.all(updates)
    },
  },

  inventory: {
    adjust: async (productId: string, variantId: string | null, delta: number) => {
      const product = await api.products.get(productId)
      if (!product) return
      if (product.variants && product.variants.length && variantId) {
        const v = product.variants.find((x: { id: string }) => x.id === variantId)
        if (!v) return
        v.stock = Math.max(0, v.stock + delta)
        await api.products.update(productId, { variants: product.variants })
      } else {
        await api.products.update(productId, { stock: Math.max(0, product.stock + delta), inStock: product.stock + delta > 0 })
      }
    },
  },

  orders: {
    createFromCheckout: async (input: any) => {
      const res = await api.orders.create(input)
      return { orderId: res.orderId, number: res.number, accessToken: res.accessToken as string }
    },
    transition: async (id: string, next: OrderStatus, note?: string) => {
      await api.orders.transition(id, next, note)
    },
    setNotes: async (id: string, notes: string) => { await api.orders.setNotes(id, notes) },
  },

  customers: {
    update: async (id: string, patch: Partial<Customer>) => { await api.customers.update(id, patch) },
  },

  coupons: {
    create: async (input: Omit<Coupon, 'id' | 'used' | 'createdAt'>): Promise<Coupon | null> => {
      return api.coupons.create(input)
    },
    update: async (id: string, patch: Partial<Coupon>) => {
      await api.coupons.update(id, patch)
    },
    remove: async (id: string) => {
      await api.coupons.remove(id)
    },
  },

  reviews: {
    create: async (input: Omit<Review, 'id' | 'status' | 'createdAt'>): Promise<Review> => {
      return api.reviews.create(input)
    },
    setStatus: async (id: string, status: Review['status']) => {
      await api.reviews.setStatus(id, status)
    },
    remove: async (id: string) => { await api.reviews.remove(id) },
  },

  content: {
    update: async (patch: Partial<StoreContent>) => {
      await api.storeContent.save(patch)
    },
  },

  settings: {
    update: async (patch: Partial<StoreSettings>) => {
      await api.settings.update(patch)
    },
  },

  users: {
    authenticate: async (email: string, password: string): Promise<AdminUser | null> => {
      try {
        const res = await api.auth.login(email, password)
        return { id: res.user.id, email: res.user.email, name: res.user.name, role: res.user.role, password: '', active: true, createdAt: new Date().toISOString() } as AdminUser
      } catch { return null }
    },
    get: async (id?: string) => {
      return null
    },
    create: async (input: Omit<AdminUser, 'id' | 'createdAt'>) => {
      return api.auth.register(input)
    },
    update: async (id: string, patch: Partial<AdminUser>) => { },
    remove: async (id: string) => { },
  },
}

export function buildClean(): DBShape {
  return {
    version: VERSION,
    products: [],
    collections: [],
    orders: [],
    customers: [],
    coupons: [],
    reviews: [],
    content: { announcement: '', heroSlides: [], testimonials: [] },
    settings: {
      storeName: 'Aurelia', tagline: 'Timeless linen essentials, made for everyday ease.',
      currency: '₹', supportEmail: 'hello@aurelia.in',
      supportPhone: '+91 98765 43210', address: 'Ring Road, Surat, Gujarat 395002',
      freeShippingThreshold: 1999, shippingFee: 99, taxRate: 5, lowStockThreshold: 4,
      paymentMethods: ['UPI', 'Card', 'Net Banking', 'Cash on Delivery'],
      socialLinks: { instagram: 'https://instagram.com', facebook: 'https://facebook.com', youtube: 'https://youtube.com' },
    },
    users: [{ id: 'u-1', name: 'Store Owner', email: 'admin@gmail.com', password: 'admin@123', role: 'owner', active: true, createdAt: new Date().toISOString() }],
  }
}

export function buildSeed(): DBShape {
  return buildClean()
}
