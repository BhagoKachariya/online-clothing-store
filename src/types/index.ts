export type Tone = 'mustard' | 'stone' | 'indigo' | 'blush'

export type ProductStatus = 'active' | 'draft' | 'archived'

export interface ProductVariant {
  id: string
  colour: string
  size: string
  stock: number
}

export interface Product {
  id: string
  name: string
  category: string
  collection: string
  price: number
  compareAt: number
  description: string
  images: string[]
  colours: string[]
  sizes: string[]
  fabric: string
  inStock: boolean
  stock: number
  bestSeller: boolean
  // extended in admin
  sku?: string
  status?: ProductStatus
  tags?: string[]
  variants?: ProductVariant[]
  createdAt?: string
  updatedAt?: string
}

export interface Collection {
  id: string
  title: string
  description: string
  image: string
  imageFile?: string
  order?: number
  visible?: boolean
}

export interface CartItem { key: string; productId: string; colour: string; size: string; qty: number }

export type OrderStatus = 'awaiting_payment' | 'payment_submitted' | 'pending' | 'confirmed' | 'paid' | 'packed' | 'shipped' | 'delivered' | 'cancelled' | 'refunded'
export type PaymentStatus = 'unpaid' | 'pending_verification' | 'paid' | 'refunded'

export interface Address {
  fullName: string
  phone: string
  line1: string
  line2?: string
  city: string
  state: string
  pincode: string
}

export interface OrderItem {
  productId: string
  name: string
  image: string
  colour: string
  size: string
  qty: number
  unitPrice: number
}

export interface TimelineEntry { status: string; at: string; note?: string }

export interface Order {
  id: string
  number: string
  customerId: string
  customerName: string
  customerEmail: string
  customerPhone: string
  items: OrderItem[]
  subtotal: number
  discount: number
  couponCode?: string
  shipping: number
  tax: number
  total: number
  status: OrderStatus
  paymentStatus: PaymentStatus
  paymentMethod: string
  address: Address
  timeline: TimelineEntry[]
  notes?: string
  createdAt: string
  updatedAt: string
}

export interface Customer {
  id: string
  name: string
  email: string
  phone: string
  addresses: Address[]
  totalSpent: number
  orderCount: number
  blocked: boolean
  notes?: string
  createdAt: string
}

export interface Coupon {
  id: string
  code: string
  type: 'percent' | 'flat' | 'fixed'
  value: number
  minSpend: number
  startsAt?: string
  expiresAt?: string
  usageLimit?: number
  used: number
  active: boolean
  createdAt: string
}

export type ReviewStatus = 'pending' | 'approved' | 'rejected'

export interface Review {
  id: string
  productId: string
  productName: string
  customerName: string
  rating: number
  title?: string
  body: string
  status: ReviewStatus
  createdAt: string
}

export interface HeroSlide {
  id: string
  heading: string
  text: string
  cta: string
  to: string
  image?: string
}

export interface Testimonial {
  id: string
  name: string
  text: string
  stars: number
}

export interface StoreContent {
  announcement: string
  heroSlides: HeroSlide[]
  testimonials: Testimonial[]
}

export interface SocialLinks {
  instagram?: string
  facebook?: string
  youtube?: string
}

export interface StoreSettings {
  storeName: string
  tagline: string
  currency: string
  supportEmail: string
  supportPhone: string
  address: string
  freeShippingThreshold: number
  shippingFee: number
  taxRate: number
  lowStockThreshold: number
  paymentMethods: string[]
  upiId?: string
  qrImage?: string
  logo?: string
  socialLinks: SocialLinks
}

export type AdminRole = 'owner' | 'manager' | 'viewer'

export interface AdminUser {
  id: string
  name: string
  email: string
  password: string
  role: AdminRole
  active: boolean
  createdAt: string
}
