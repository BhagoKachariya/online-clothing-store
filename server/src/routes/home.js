import { readFile } from 'fs/promises'
import express from 'express'
import { auth } from '../middleware/auth.js'
import Setting from '../models/Setting.js'
import Collection from '../models/Collection.js'
import Product from '../models/Product.js'

const router = express.Router()

const CONTENT_FILE = new URL('../home-content.json', import.meta.url)
const CONTENT_SECTIONS = ['fabricStories', 'faqs', 'marquee', 'styleNotes', 'features', 'text', 'stats', 'testimonials', 'about', 'contact', 'policies', 'sizeGuide', 'site', 'collectionsPage']

// Defaults live in home-content.json; a Setting with key "home.<name>" overrides one.
async function readContent() {
  const content = JSON.parse(await readFile(CONTENT_FILE, 'utf8'))
  const keys = [...new Set([...Object.keys(content), ...CONTENT_SECTIONS])].map((k) => `home.${k}`)
  const docs = await Setting.find({ key: { $in: keys } })
  docs.forEach((d) => {
    const k = d.key.slice(5)
    content[k] = k === 'text' ? { ...content.text, ...d.value } : d.value
  })
  return content
}

const readValue = async (key) => (await Setting.findOne({ key }))?.value
const writeValue = (key, value) => Setting.findOneAndUpdate({ key }, { value }, { upsert: true })

const sectionList = (key) => async (req, res) => {
  try {
    const content = await readContent()
    const value = content[key]
    res.json(Array.isArray(value) ? value : [])
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}

const sectionObject = (key) => async (req, res) => {
  try {
    const content = await readContent()
    const value = content[key]
    res.json(value && typeof value === 'object' && !Array.isArray(value) ? value : {})
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}

const slugify = (value) => value.toLowerCase().trim().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

// ---------------------------------------------------------------------------
// Home page content (section-wise)
// ---------------------------------------------------------------------------

// Everything at once (kept for backwards compatibility).
router.get('/content', async (req, res) => {
  try {
    res.json(await readContent())
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Admin: update one or more home content sections. Stored as Settings so the
// storefront picks them up immediately.
router.put('/content', auth, async (req, res) => {
  try {
    const body = req.body
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({ error: 'Invalid content payload' })
    }
    const keys = Object.keys(body).filter((k) => CONTENT_SECTIONS.includes(k))
    if (!keys.length) {
      return res.status(400).json({ error: `No valid sections. Allowed: ${CONTENT_SECTIONS.join(', ')}` })
    }
    for (const k of keys) {
      if (k === 'text') {
        await writeValue('home.text', { ...(await readValue('home.text')), ...body.text })
      } else {
        await writeValue(`home.${k}`, body[k])
      }
    }
    res.json({ ok: true, updated: keys })
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

// Page wording shared by the home page sections.
router.get('/text', async (req, res) => {
  try {
    res.json((await readContent()).text ?? {})
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/stats', sectionList('stats'))
router.get('/features', sectionList('features'))
router.get('/marquee', sectionList('marquee'))
router.get('/style-notes', sectionList('styleNotes'))
router.get('/good-to-know', sectionList('faqs'))
router.get('/testimonials', sectionList('testimonials'))

// Other storefront pages
router.get('/about', sectionObject('about'))
router.get('/contact', sectionObject('contact'))
router.get('/policies', sectionObject('policies'))
router.get('/size-guide', sectionObject('sizeGuide'))
router.get('/site', sectionObject('site'))
router.get('/collections-page', sectionObject('collectionsPage'))

router.get('/fabric-library', async (req, res) => {
  try {
    const content = await readContent()
    const stories = Array.isArray(content.fabricStories) ? content.fabricStories : []
    const collections = await Collection.find({ visible: true })
    const resolved = stories.map((story) => {
      const match = typeof story?.to === 'string' && story.to.match(/^\/collections\/([^/]+)$/)
      if (!match) return story
      const collection = collections.find((c) => String(c._id) === match[1] || slugify(c.title) === match[1])
      return collection ? { ...story, to: `/collections/${collection._id}` } : story
    })
    res.json(resolved)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/aurelia-craft', async (req, res) => {
  try {
    const content = await readContent()
    const text = content.text ?? {}
    res.json({
      label: text['Home.5'] ?? '',
      caption: text['Home.6'] ?? '',
      kicker: text['Home.7'] ?? '',
      heading: text['Home.8'] ?? '',
      headingAccent: text['Home.9'] ?? '',
      body: text['Home.10'] ?? '',
      cta: text['Home.11'] ?? '',
      secondaryCta: text['Home.12'] ?? '',
      image: text.craftImage ?? '',
      stats: Array.isArray(content.stats) ? content.stats : [],
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/aurelia-promise', async (req, res) => {
  try {
    const content = await readContent()
    const text = content.text ?? {}
    res.json({
      kicker: text['Home.17'] ?? '',
      heading: text['Home.18'] ?? '',
      body: text['Home.19'] ?? '',
      features: Array.isArray(content.features) ? content.features : [],
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ---------------------------------------------------------------------------
// Home page catalogue sections
// ---------------------------------------------------------------------------

router.get('/featured-products', async (req, res) => {
  try {
    const products = await Product.find({ status: 'active' }).sort({ createdAt: -1 }).limit(8)
    res.json(products)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/wider-wardrobe', async (req, res) => {
  try {
    const products = await Product.find({ status: 'active' }).sort({ createdAt: -1 })
    // Once the catalogue grows past the first edit, show the next batch.
    // With a small catalogue, show everything so the section is never empty.
    res.json(products.length > 8 ? products.slice(8, 20) : products)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/best-sellers', async (req, res) => {
  try {
    const products = await Product.find({ bestSeller: true, status: 'active' }).sort({ createdAt: -1 }).limit(12)
    res.json(products)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/featured-collections', async (req, res) => {
  try {
    const collections = await Collection.find({ visible: true }).sort({ order: 1 }).limit(6)
    res.json(collections)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/shop-collections', async (req, res) => {
  try {
    const collections = await Collection.find({ visible: true }).sort({ order: 1 })
    res.json(collections)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ---------------------------------------------------------------------------
// Admin "Store content": announcement, hero slides and testimonials
// ---------------------------------------------------------------------------

router.get('/store-content', async (req, res) => {
  try {
    const file = JSON.parse(await readFile(CONTENT_FILE, 'utf8'))
    const text = { ...file.text, ...(await readValue('home.text')) }
    const banners = await Setting.find({ key: /^home\.banner\./ }).sort({ key: 1 })
    res.json({
      announcement: text.announcement,
      heroSlides: banners.map((d) => ({ ...d.value, id: d.value.id || d.key })),
      testimonials: (await readValue('home.testimonials')) ?? file.testimonials,
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.put('/store-content', auth, async (req, res) => {
  try {
    const { announcement, heroSlides, testimonials } = req.body
    if (!Array.isArray(heroSlides) || !Array.isArray(testimonials)) return res.status(400).json({ error: 'Invalid content' })
    await writeValue('home.text', { ...(await readValue('home.text')), announcement })
    await writeValue('home.testimonials', testimonials)
    // Keys sort as text, so pad the number to keep slide order.
    const keys = heroSlides.map((_, i) => `home.banner.${String(i + 1).padStart(3, '0')}`)
    await Promise.all(heroSlides.map((s, i) => writeValue(keys[i], s)))
    await Setting.deleteMany({ key: { $regex: /^home\.banner\./, $nin: keys } })
    res.json({ ok: true })
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.get('/config', auth, async (req, res) => {
  try {
    const docs = await Setting.find()
    const obj = {}
    docs.forEach((d) => { obj[d.key] = d.value })
    res.json(obj)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/banners', async (req, res) => {
  try {
    const docs = await Setting.find({ key: { $regex: /^home\.banner\./ } }).sort({ key: 1 })
    const banners = docs.map((d) => ({
      id: d.value?.id || d.key,
      ...d.value,
    }))
    res.json(banners)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router
