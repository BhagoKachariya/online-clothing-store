import express from 'express'
import Coupon from '../models/Coupon.js'
import { auth } from '../middleware/auth.js'

const router = express.Router()

// Public: currently valid coupons for cart / checkout calculations.
router.get('/public', async (req, res) => {
  try {
    const now = new Date()
    const coupons = await Coupon.find({ active: true }).sort({ createdAt: -1 })
      .select('code type value minSpend startsAt expiresAt usageLimit used active')
    res.json(coupons.filter((c) => (!c.startsAt || now >= new Date(c.startsAt))
      && (!c.expiresAt || now <= new Date(c.expiresAt))
      && (!c.usageLimit || c.used < c.usageLimit)))
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/', auth, async (req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 })
  res.json(coupons)
})

router.post('/', auth, async (req, res) => {
  try {
    const c = new Coupon(req.body)
    await c.save()
    res.status(201).json(c)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.patch('/:id', auth, async (req, res) => {
  try {
    const c = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true })
    if (!c) return res.status(404).json({ error: 'Not found' })
    res.json(c)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.delete('/:id', auth, async (req, res) => {
  await Coupon.findByIdAndDelete(req.params.id)
  res.json({ ok: true })
})

export default router
