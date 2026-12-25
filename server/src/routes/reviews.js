import express from 'express'
import Review from '../models/Review.js'
import { auth, optionalAdmin } from '../middleware/auth.js'
import { rateLimit } from '../middleware/rateLimit.js'
import Product from '../models/Product.js'

const router = express.Router()

router.get('/', optionalAdmin, async (req, res) => {
  try {
    const { productId, status } = req.query
    const filter = {}
    if (productId) filter.productId = String(productId)
    if (!req.user) filter.status = 'approved'
    else if (status) filter.status = String(status)
    res.json(await Review.find(filter).sort({ createdAt: -1 }))
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.post('/', rateLimit(5), async (req, res) => {
  try {
    const { productId, customerName, rating, title, body } = req.body
    const product = await Product.findById(String(productId))
    if (!product) return res.status(404).json({ error: 'Product not found' })
    const r = await Review.create({
      productId: product._id, productName: product.name, rating,
      customerName: String(customerName ?? '').trim().slice(0, 60),
      title: String(title ?? '').trim().slice(0, 120),
      body: String(body ?? '').trim().slice(0, 2000),
      status: 'pending',
    })
    res.status(201).json(r)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.delete('/:id', auth, async (req, res) => {
  try {
    await Review.findByIdAndDelete(req.params.id)
    res.json({ ok: true })
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.patch('/:id/status', auth, async (req, res) => {
  try {
    const { status } = req.body
    const r = await Review.findByIdAndUpdate(req.params.id, { status }, { new: true })
    if (!r) return res.status(404).json({ error: 'Not found' })
    res.json(r)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

export default router
