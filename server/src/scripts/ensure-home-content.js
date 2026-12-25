/**
 * Ensures every home page section has data.
 *
 * Talks to the running API as an admin (logs in with ADMIN_EMAIL / ADMIN_PASSWORD)
 * and adds any missing content, banners, testimonials, collections or products
 * through the admin endpoints. Safe to run repeatedly: it only fills gaps.
 *
 * Usage (from /server): npm run ensure-home
 */
import { readFileSync } from 'node:fs'
import dotenv from 'dotenv'

dotenv.config()

const API = process.env.API_BASE || `http://localhost:${process.env.PORT || 5001}/api`
const email = process.env.ADMIN_EMAIL
const password = process.env.ADMIN_PASSWORD

const readJson = (rel) => JSON.parse(readFileSync(new URL(rel, import.meta.url), 'utf8').replace(/^\uFEFF/, ''))
const homeDefaults = readJson('../home-content.json')
const bannerDefaults = readJson('../seeds/data/banners.json').map((b) => ({ ...b.value, id: b.value.id || b.key }))
const collectionDefaults = readJson('../seeds/data/collections.json')
const productDefaults = readJson('../seeds/data/products.json')
const storeSettingsDefaults = readJson('../seeds/data/store-settings.json')

let token = ''
async function call(path, opts = {}) {
  const res = await fetch(`${API}${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...opts.headers,
    },
  })
  const text = await res.text()
  const data = text ? JSON.parse(text) : null
  if (!res.ok) throw new Error(`${opts.method || 'GET'} ${path} failed (${res.status}): ${data?.error || text}`)
  return data
}

const isEmpty = (v) => v == null || (Array.isArray(v) && v.length === 0) || (typeof v === 'string' && !v.trim())
const changed = (a, b) => JSON.stringify(a) !== JSON.stringify(b)

// Adds defaults for any missing keys while keeping existing admin edits.
function mergeDefaults(current, defaults) {
  if (Array.isArray(defaults)) return Array.isArray(current) && current.length ? current : defaults
  if (defaults && typeof defaults === 'object') {
    const base = current && typeof current === 'object' && !Array.isArray(current) ? current : {}
    const out = { ...base }
    for (const [key, value] of Object.entries(defaults)) out[key] = mergeDefaults(base[key], value)
    return out
  }
  return isEmpty(current) ? defaults : current
}

async function login() {
  if (!email || !password) throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in server/.env')
  for (let attempt = 1; attempt <= 20; attempt++) {
    try {
      const res = await call('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })
      token = res.token
      console.log(`[ensure-home] logged in as admin ${email}`)
      return
    } catch (err) {
      if (attempt === 20) throw err
      await new Promise((r) => setTimeout(r, 1500))
    }
  }
}

async function ensureSettings() {
  const config = await call('/home/config')
  const patch = {}
  for (const [key, value] of Object.entries(storeSettingsDefaults)) {
    if (key === 'socialLinks') {
      const existing = config.socialLinks ?? {}
      const merged = { ...value, ...existing }
      if (changed(merged, existing)) patch.socialLinks = merged
    } else if (isEmpty(config[key])) {
      patch[key] = value
    }
  }
  if (Object.keys(patch).length) {
    await call('/settings', { method: 'PATCH', body: JSON.stringify(patch) })
    console.log('[ensure-home] added missing store settings via admin API:', Object.keys(patch).join(', '))
  } else {
    console.log('[ensure-home] store settings already complete')
  }
}

async function ensurePageContent() {
  const sections = [
    ['about', '/home/about'],
    ['contact', '/home/contact'],
    ['policies', '/home/policies'],
    ['sizeGuide', '/home/size-guide'],
    ['site', '/home/site'],
    ['collectionsPage', '/home/collections-page'],
  ]
  const config = await call('/home/config')
  const updates = {}
  for (const [key, path] of sections) {
    const current = await call(path)
    const merged = mergeDefaults(current, homeDefaults[key] ?? {})
    if (!config[`home.${key}`] || changed(merged, current)) updates[key] = merged
  }
  if (Object.keys(updates).length) {
    await call('/home/content', { method: 'PUT', body: JSON.stringify(updates) })
    console.log('[ensure-home] added missing storefront page content via admin API:', Object.keys(updates).join(', '))
  } else {
    console.log('[ensure-home] storefront page content already complete')
  }
}

async function ensureStoreContent() {
  const store = await call('/home/store-content')
  const next = {
    announcement: isEmpty(store.announcement)
      ? 'Free shipping on orders above ₹1,999 · Easy 15-day returns'
      : store.announcement,
    heroSlides: Array.isArray(store.heroSlides) && store.heroSlides.length ? store.heroSlides : bannerDefaults,
    testimonials: Array.isArray(store.testimonials) && store.testimonials.length ? store.testimonials : (homeDefaults.testimonials ?? []),
  }
  if (changed(store, next)) {
    await call('/home/store-content', { method: 'PUT', body: JSON.stringify(next) })
    console.log('[ensure-home] added missing store content (announcement / hero slides / testimonials) via admin API')
  } else {
    console.log('[ensure-home] store content already complete')
  }
}

async function ensureContentSections() {
  const endpoints = [
    ['marquee', '/home/marquee'],
    ['styleNotes', '/home/style-notes'],
    ['fabricStories', '/home/fabric-library'],
    ['faqs', '/home/good-to-know'],
    ['features', '/home/features'],
    ['stats', '/home/stats'],
    ['testimonials', '/home/testimonials'],
  ]
  const updates = {}
  for (const [key, path] of endpoints) {
    const current = await call(path)
    if (isEmpty(current) && !isEmpty(homeDefaults[key])) updates[key] = homeDefaults[key]
  }
  if (Object.keys(updates).length) {
    await call('/home/content', { method: 'PUT', body: JSON.stringify(updates) })
    console.log('[ensure-home] added missing content sections via admin API:', Object.keys(updates).join(', '))
  } else {
    console.log('[ensure-home] content sections already complete')
  }
}

async function ensureCollections() {
  let collections = await call('/home/shop-collections')
  if (collections.length) {
    console.log(`[ensure-home] collections already present (${collections.length})`)
    return collections
  }
  for (const c of collectionDefaults) {
    await call('/collections', { method: 'POST', body: JSON.stringify(c) })
  }
  collections = await call('/home/shop-collections')
  console.log(`[ensure-home] added missing collections via admin API (${collections.length})`)
  return collections
}

async function ensureProducts(collections) {
  let products = await call('/home/featured-products')
  if (products.length) {
    console.log(`[ensure-home] products already present (${products.length})`)
    return products
  }
  const byTitle = Object.fromEntries(collections.map((c) => [c.title, c.id || c._id]))
  for (const p of productDefaults) {
    const { image, ...rest } = p
    const body = {
      ...rest,
      collection: byTitle[p.collection] ?? p.collection,
      images: p.images ?? (image ? [image] : []),
      status: p.status || 'active',
    }
    await call('/products', { method: 'POST', body: JSON.stringify(body) })
  }
  products = await call('/home/featured-products')
  console.log(`[ensure-home] added missing products via admin API (${products.length})`)
  return products
}

async function main() {
  await login()
  await ensureSettings()
  await ensureStoreContent()
  await ensureContentSections()
  await ensurePageContent()
  const collections = await ensureCollections()
  await ensureProducts(collections)

  // Final verification of every home section endpoint.
  const checks = [
    ['store settings', '/settings'],
    ['banners', '/home/banners'],
    ['marquee', '/home/marquee'],
    ['featured products', '/home/featured-products'],
    ['shop collections', '/home/shop-collections'],
    ['style notes', '/home/style-notes'],
    ['best sellers', '/home/best-sellers'],
    ['fabric library', '/home/fabric-library'],
    ['wider wardrobe', '/home/wider-wardrobe'],
    ['good to know', '/home/good-to-know'],
    ['features', '/home/features'],
    ['testimonials', '/home/testimonials'],
    ['text', '/home/text'],
    ['about page', '/home/about'],
    ['contact page', '/home/contact'],
    ['policies', '/home/policies'],
    ['size guide', '/home/size-guide'],
    ['site text', '/home/site'],
    ['collections page', '/home/collections-page'],
  ]
  let missing = 0
  for (const [label, path] of checks) {
    const value = await call(path)
    const empty = isEmpty(value)
    if (empty) missing++
    console.log(`[ensure-home] ${empty ? 'MISSING' : 'OK     '} ${label} (${path})`)
  }
  if (missing) {
    console.error(`[ensure-home] ${missing} section endpoint(s) still return no data`)
    process.exitCode = 1
  } else {
    console.log('[ensure-home] all home page sections have data')
  }
}

main().catch((err) => {
  console.error('[ensure-home] FAILED:', err.message)
  process.exit(1)
})
