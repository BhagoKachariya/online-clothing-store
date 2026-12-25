import express from 'express'
import Collection from '../models/Collection.js'
import { auth } from '../middleware/auth.js'

const router = express.Router()

router.get('/', async (req, res) => {
  const { page, limit } = req.query
  const lim = Number(limit || 50)
  const skip = page != null ? (Number(page) - 1) * lim : 0
  const [items, total] = await Promise.all([
    Collection.find().sort({ order: 1 }).skip(skip).limit(lim),
    Collection.countDocuments(),
  ])
  if (page != null) {
    return res.json({ items, total, page: Number(page), pages: Math.max(1, Math.ceil(total / lim)) })
  }
  res.json(items)
})

router.post('/', auth, async (req, res) => {
  try {
    const c = new Collection(req.body)
    await c.save()
    res.status(201).json(c)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.patch('/:id', auth, async (req, res) => {
  try {
    const c = await Collection.findByIdAndUpdate(req.params.id, req.body, { new: true })
    if (!c) return res.status(404).json({ error: 'Not found' })
    res.json(c)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.delete('/:id', auth, async (req, res) => {
  await Collection.findByIdAndDelete(req.params.id)
  res.json({ ok: true })
})

export default router
