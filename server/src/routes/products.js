import express from 'express'
import mongoose from 'mongoose'
import Product from '../models/Product.js'
import { auth } from '../middleware/auth.js'

const router = express.Router()

router.get('/', async (req, res) => {
  const { status, collection, search, limit = 50 } = req.query
  const filter = {}
  if (status) filter.status = status
  if (collection) filter.collection = collection
  if (search) filter.name = { $regex: search, $options: 'i' }
  const products = await Product.find(filter).sort({ createdAt: -1 }).limit(Number(limit))
  res.json(products)
})

router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Product not found' })
    const product = await Product.findById(req.params.id)
    if (!product) return res.status(404).json({ error: 'Product not found' })
    res.json(product)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.post('/', auth, async (req, res) => {
  try {
    const product = new Product(req.body)
    await product.save()
    res.status(201).json(product)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.patch('/:id', auth, async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    if (!product) return res.status(404).json({ error: 'Product not found' })
    res.json(product)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.delete('/', auth, async (req, res) => {
  try {
    const { ids } = req.body
    await Product.deleteMany({ _id: { $in: ids } })
    res.json({ ok: true })
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

export default router
