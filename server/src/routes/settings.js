import express from 'express'
import Setting from '../models/Setting.js'
import { auth } from '../middleware/auth.js'

const router = express.Router()

// Public: shoppers need these. Only the listed keys are returned.
const PUBLIC_KEYS = ['storeName', 'tagline', 'currency', 'supportEmail', 'supportPhone', 'address', 'freeShippingThreshold', 'shippingFee', 'taxRate', 'lowStockThreshold', 'paymentMethods', 'socialLinks', 'upiId', 'qrImage', 'logo']

// Older seeds stored some settings under site.* keys. Fall back to those when
// the flat key has not been saved yet.
const LEGACY_KEYS = {
  storeName: 'site.name',
  tagline: 'site.tagline',
  currency: 'site.currency',
  supportEmail: 'site.contact.email',
  freeShippingThreshold: 'site.shipping.freeThreshold',
}

router.get('/', async (req, res) => {
  try {
    const keys = [...PUBLIC_KEYS, ...Object.values(LEGACY_KEYS)]
    const docs = await Setting.find({ key: { $in: keys } })
    const byKey = new Map(docs.map((d) => [d.key, d.value]))
    const out = {}
    for (const key of PUBLIC_KEYS) {
      const value = byKey.get(key) ?? (LEGACY_KEYS[key] ? byKey.get(LEGACY_KEYS[key]) : undefined)
      if (value !== undefined) out[key] = value
    }
    res.json(out)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.patch('/', auth, async (req, res) => {
  try {
    const updates = req.body
    for (const [key, value] of Object.entries(updates)) {
      if (!PUBLIC_KEYS.includes(key)) continue
      await Setting.findOneAndUpdate({ key }, { value }, { upsert: true, new: true })
    }
    res.json({ ok: true })
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

export default router
