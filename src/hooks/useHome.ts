import { useEffect, useState } from 'react'
import { api, onDataChange } from '../lib/api'
import type { Product, Collection } from '../types'

export interface HomeCraft {
  label: string
  caption: string
  kicker: string
  heading: string
  headingAccent: string
  body: string
  cta: string
  secondaryCta: string
  image: string
  stats: { value: string; label: string }[]
}

export interface HomePromise {
  kicker: string
  heading: string
  body: string
  features: { title: string; text: string }[]
}

export interface HomeBanner {
  id: string
  heading: string
  text: string
  cta: string
  to: string
  image?: string
}

export interface SiteText {
  headerTagline?: string
  atelierNote?: string
  searchPlaceholder?: string
  searchHints?: string
  searchEscHint?: string
  mobileExploreLabel?: string
  mobileAtelierLabel?: string
  nav?: {
    home?: string
    collections?: string
    about?: string
    contact?: string
    wishlist?: string
    cart?: string
    account?: string
    signIn?: string
  }
  footerAbout?: string
  footerQuickHeading?: string
  footerSupportHeading?: string
  footerContactHeading?: string
  footerLinks?: {
    allCollections?: string
    search?: string
    wishlist?: string
    about?: string
    contact?: string
    cart?: string
    shippingReturns?: string
    sizeGuide?: string
  }
  footerPayments?: string
  footerCopyright?: string
  orderThanks?: string
  orderDemoNote?: string
  orderNotFoundTitle?: string
  orderNotFoundText?: string
  checkoutDemoNote?: string
  secureCheckoutNote?: string
  loginNote?: string
  defaultState?: string
  searchEmpty?: string
  checkoutStates?: string[]
  swatches?: Record<string, string>
}

export interface AboutContent {
  kicker?: string
  heading?: string
  image?: string
  body?: string[] | string
  ctaLabel?: string
  ctaTo?: string
}

export interface ContactContent {
  kicker?: string
  heading?: string
  intro?: string
  success?: string
  submitLabel?: string
}

export interface PolicyBlock {
  title?: string
  body?: string
}

export interface PoliciesContent {
  shippingReturns?: {
    heading?: string
    shipping?: PolicyBlock
    returns?: PolicyBlock
    exchanges?: PolicyBlock
  }
  product?: {
    careTitle?: string
    care?: string
    shippingTitle?: string
    shipping?: string
    returnsTitle?: string
    returns?: string
  }
}

export interface SizeRow {
  size: string
  bust: string
  waist: string
  hips: string
  fit: string
}

export interface SizeGuideContent {
  heading?: string
  intro?: string
  note?: string
  rows?: SizeRow[]
}

export interface CollectionsPageContent {
  kicker?: string
  heading?: string
  summary?: string
  emptyTitle?: string
  emptyText?: string
  backHome?: string
  collectionEmpty?: string
  notFoundTitle?: string
  browseLabel?: string
}

const loaders = {
  text: () => api.home.text(),
  stats: () => api.home.stats(),
  features: () => api.home.features(),
  marquee: () => api.home.marquee(),
  styleNotes: () => api.home.styleNotes(),
  fabricLibrary: () => api.home.fabricLibrary(),
  goodToKnow: () => api.home.goodToKnow(),
  testimonials: () => api.home.testimonials(),
  craft: () => api.home.craft(),
  promise: () => api.home.promise(),
  banners: () => api.home.banners(),
  featuredProducts: () => api.home.featuredProducts(),
  widerWardrobe: () => api.home.widerWardrobe(),
  shopCollections: () => api.home.shopCollections(),
  bestSellers: () => api.home.bestSellers(),
  about: () => api.home.about(),
  contact: () => api.home.contact(),
  policies: () => api.home.policies(),
  sizeGuide: () => api.home.sizeGuide(),
  site: () => api.home.site(),
  collectionsPage: () => api.home.collectionsPage(),
} as const

type SectionKey = keyof typeof loaders

const cache = new Map<SectionKey, Promise<any>>()
onDataChange(() => cache.clear())

function load(key: SectionKey) {
  if (!cache.has(key)) {
    const promise = loaders[key]().catch((err) => {
      cache.delete(key)
      throw err
    })
    cache.set(key, promise)
  }
  return cache.get(key)!
}

function useSection<T>(key: SectionKey, fallback: T): T {
  const [data, setData] = useState<T>(fallback)
  useEffect(() => {
    let active = true
    load(key)
      .then((value) => { if (active) setData((value ?? fallback) as T) })
      .catch(() => { if (active) setData(fallback) })
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return data
}

export const useHomeText = () => useSection<Record<string, string>>('text', {})
export const useHomeStats = () => useSection<{ value: string; label: string }[]>('stats', [])
export const useHomeFeatures = () => useSection<{ title: string; text: string }[]>('features', [])
export const useMarquee = () => useSection<string[]>('marquee', [])
export const useStyleNotes = () => useSection<any[]>('styleNotes', [])
export const useFabricLibrary = () => useSection<any[]>('fabricLibrary', [])
export const useGoodToKnow = () => useSection<any[]>('goodToKnow', [])
export const useTestimonials = () => useSection<any[]>('testimonials', [])
export const useCraft = () => useSection<HomeCraft | null>('craft', null)
export const usePromise = () => useSection<HomePromise | null>('promise', null)
export const useBanners = () => useSection<HomeBanner[]>('banners', [])
export const useFeaturedProducts = () => useSection<Product[]>('featuredProducts', [])
export const useWiderWardrobe = () => useSection<Product[]>('widerWardrobe', [])
export const useShopCollections = () => useSection<Collection[]>('shopCollections', [])
export const useBestSellers = () => useSection<Product[]>('bestSellers', [])
export const useAbout = () => useSection<AboutContent>('about', {})
export const useContact = () => useSection<ContactContent>('contact', {})
export const usePolicies = () => useSection<PoliciesContent>('policies', {})
export const useSizeGuide = () => useSection<SizeGuideContent>('sizeGuide', {})
export const useSite = () => useSection<SiteText>('site', {})
export const useCollectionsPage = () => useSection<CollectionsPageContent>('collectionsPage', {})
