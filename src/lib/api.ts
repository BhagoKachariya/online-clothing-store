const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5001/api'

export const SHOPPER_TOKEN_KEY = 'aurelia.shopper.token'

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message) }
}

/** Header for requests made as the signed-in shopper instead of the admin. */
function asShopper(): Record<string, string> {
  const t = typeof localStorage === 'undefined' ? null : localStorage.getItem(SHOPPER_TOKEN_KEY)
  return t ? { Authorization: `Bearer ${t}` } : {}
}

function token() {
  if (typeof localStorage === 'undefined') return null
  return localStorage.getItem('aurelia.token')
}

const listeners = new Set<() => void>()
/** Runs fn after any successful create, update or delete. */
export const onDataChange = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } }

// MongoDB returns _id; the app uses id.
function withId(v: any): any {
  if (Array.isArray(v)) return v.map(withId)
  if (!v || typeof v !== 'object') return v
  const o: any = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, withId(x)]))
  if (o._id && !o.id) o.id = o._id
  return o
}

async function request(path: string, opts: RequestInit = {}): Promise<any> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(token() ? { Authorization: `Bearer ${token()}` } : {}),
      ...opts.headers,
    },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new ApiError(err.error || `Request failed ${res.status}`, res.status)
  }
  const data = res.status === 204 ? null : withId(await res.json())
  if (opts.method && opts.method !== 'GET' && !path.startsWith('/auth')) listeners.forEach((fn) => fn())
  return data
}

async function uploadFile(path: string, file: File): Promise<{ url: string; publicId: string }> {
  const form = new FormData()
  form.append('image', file)
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token()}` },
    body: form,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || `Upload failed ${res.status}`)
  }
  return res.json()
}

export const api = {
  // ---- auth ----
  auth: {
    login: (email: string, password: string) =>
      request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
    register: (body: { name: string; email: string; password: string; role?: string }) =>
      request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  },

  // ---- products ----
  products: {
    list: (params?: { status?: string; collection?: string; search?: string; sort?: string; page?: number; limit?: number }) => {
      const qs = new URLSearchParams()
      if (params?.status) qs.set('status', params.status)
      if (params?.collection) qs.set('collection', params.collection)
      if (params?.search) qs.set('search', params.search)
      if (params?.page != null) qs.set('page', String(params.page))
      if (params?.limit != null) qs.set('limit', String(params.limit))
      return request(`/products?${qs}`)
    },
    get: (id: string) => request(`/products/${id}`),
    create: (body: any) => request('/products', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: any) => request(`/products/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    remove: (ids: string | string[]) =>
      request('/products', { method: 'DELETE', body: JSON.stringify({ ids }) }),
  },

  // ---- collections ----
  collections: {
    list: (params?: { page?: number; limit?: number }) => {
      const qs = new URLSearchParams()
      if (params?.page != null) qs.set('page', String(params.page))
      if (params?.limit != null) qs.set('limit', String(params.limit))
      return request(`/collections?${qs}`)
    },
    create: (body: any) => request('/collections', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: any) => request(`/collections/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    remove: (id: string) => request(`/collections/${id}`, { method: 'DELETE' }),
  },

  // ---- orders ----
  orders: {
    list: (params?: { status?: string; payment?: string; page?: number; limit?: number }) => {
      const qs = new URLSearchParams()
      if (params?.status) qs.set('status', params.status)
      if (params?.page != null) qs.set('page', String(params.page))
      if (params?.limit != null) qs.set('limit', String(params.limit))
      return request(`/orders?${qs}`)
    },
    get: (id: string, accessToken?: string) =>
      request(`/orders/${id}${accessToken ? `?t=${encodeURIComponent(accessToken)}` : ''}`, { headers: asShopper() }),
    mine: () => request('/account/orders', { headers: asShopper() }),
    create: (body: any) => request('/orders', { method: 'POST', body: JSON.stringify(body), headers: asShopper() }),
    submitPaymentProof: (id: string, body: any, accessToken?: string) =>
      request(`/orders/${id}/payment-proof${accessToken ? `?t=${encodeURIComponent(accessToken)}` : ''}`, { method: 'POST', body: JSON.stringify(body), headers: asShopper() }),
    approvePayment: (id: string) => request(`/orders/${id}/approve-payment`, { method: 'PATCH' }),
    rejectPayment: (id: string, reason: string) => request(`/orders/${id}/reject-payment`, { method: 'PATCH', body: JSON.stringify({ reason }) }),
    ship: (id: string, courier: string, trackingNumber: string) => request(`/orders/${id}/ship`, { method: 'PATCH', body: JSON.stringify({ courier, trackingNumber }) }),
    setNotes: (id: string, notes: string) => request(`/orders/${id}/notes`, { method: 'PATCH', body: JSON.stringify({ notes }) }),
    transition: (id: string, status: string, note?: string) =>
      request(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status, note }) }),
  },

  // ---- customers ----
  customers: {
    list: (params?: { search?: string; sort?: string; page?: number; limit?: number }) => {
      const qs = new URLSearchParams()
      if (params?.search) qs.set('search', params.search)
      if (params?.sort) qs.set('sort', params.sort)
      if (params?.page != null) qs.set('page', String(params.page))
      if (params?.limit != null) qs.set('limit', String(params.limit))
      return request(`/customers?${qs}`)
    },
    update: (id: string, body: any) => request(`/customers/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  },

  // ---- coupons ----
  coupons: {
    list: () => request('/coupons'),
    listPublic: () => request('/coupons/public'),
    create: (body: any) => request('/coupons', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: any) => request(`/coupons/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    remove: (id: string) => request(`/coupons/${id}`, { method: 'DELETE' }),
  },

  // ---- reviews ----
  reviews: {
    list: (params?: { productId?: string; status?: string; page?: number; limit?: number }) => {
      const qs = new URLSearchParams()
      if (params?.productId) qs.set('productId', params.productId)
      if (params?.status) qs.set('status', params.status)
      if (params?.page != null) qs.set('page', String(params.page))
      if (params?.limit != null) qs.set('limit', String(params.limit))
      return request(`/reviews?${qs}`)
    },
    create: (body: any) => request('/reviews', { method: 'POST', body: JSON.stringify(body) }),
    setStatus: (id: string, status: string) =>
      request(`/reviews/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    remove: (id: string) => request(`/reviews/${id}`, { method: 'DELETE' }),
  },

  // ---- wishlist ----
  wishlist: {
    list: () => request('/wishlist', { headers: asShopper() }),
    add: (productId: string) => request('/wishlist', { method: 'POST', body: JSON.stringify({ productId }), headers: asShopper() }),
    remove: (productId: string) => request('/wishlist', { method: 'DELETE', body: JSON.stringify({ productId }), headers: asShopper() }),
  },

  // ---- shopper account ----
  account: {
    signup: (body: { name: string; email: string; phone: string; password: string }) =>
      request('/account/signup', { method: 'POST', body: JSON.stringify(body) }),
    login: (email: string, password: string) => request('/account/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
    me: () => request('/account/me', { headers: asShopper() }),
    update: (body: any) => request('/account/me', { method: 'PATCH', body: JSON.stringify(body), headers: asShopper() }),
    password: (currentPassword: string, newPassword: string) =>
      request('/account/password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }), headers: asShopper() }),
  },

  // ---- settings ----
  settings: {
    list: () => request('/settings'),
    update: (updates: Record<string, any>) => request('/settings', { method: 'PATCH', body: JSON.stringify(updates) }),
  },

  // ---- home page content (section-wise) ----
  content: {
    get: () => request('/home/content'),
  },

  home: {
    content: () => request('/home/content'),
    saveContent: (body: Record<string, any>) => request('/home/content', { method: 'PUT', body: JSON.stringify(body) }),
    text: () => request('/home/text'),
    stats: () => request('/home/stats'),
    features: () => request('/home/features'),
    marquee: () => request('/home/marquee'),
    craft: () => request('/home/aurelia-craft'),
    promise: () => request('/home/aurelia-promise'),
    styleNotes: () => request('/home/style-notes'),
    fabricLibrary: () => request('/home/fabric-library'),
    goodToKnow: () => request('/home/good-to-know'),
    testimonials: () => request('/home/testimonials'),
    featuredProducts: () => request('/home/featured-products'),
    widerWardrobe: () => request('/home/wider-wardrobe'),
    bestSellers: () => request('/home/best-sellers'),
    shopCollections: () => request('/home/shop-collections'),
    banners: () => request('/home/banners'),
    about: () => request('/home/about'),
    contact: () => request('/home/contact'),
    policies: () => request('/home/policies'),
    sizeGuide: () => request('/home/size-guide'),
    site: () => request('/home/site'),
    collectionsPage: () => request('/home/collections-page'),
  },

  // ---- store content (admin) ----
  storeContent: {
    get: () => request('/home/store-content'),
    save: (body: any) => request('/home/store-content', { method: 'PUT', body: JSON.stringify(body) }),
  },

  // ---- banners ----
  banners: {
    list: () => request('/home/banners'),
  },

  // ---- upload ----
  upload: {
    image: (file: File) => uploadFile('/upload', file),
  },
}

export type { } 
