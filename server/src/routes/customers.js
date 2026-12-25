import express from 'express'
import Customer from '../models/Customer.js'
import { auth } from '../middleware/auth.js'

const router = express.Router()

router.get('/', auth, async (req, res) => {
  const { search, page, limit, sort } = req.query
  const filter = {}
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { phone: { $regex: search, $options: 'i' } },
    ]
  }
  const lim = Number(limit || 50)
  const skip = page != null ? (Number(page) - 1) * lim : 0
  const sortMap = { 'totalSpent-desc': { totalSpent: -1 }, 'totalSpent-asc': { totalSpent: 1 }, 'name': { name: 1 } }
  const sortSpec = sortMap[sort] || { createdAt: -1 }
  const [items, total] = await Promise.all([
    Customer.find(filter).sort(sortSpec).skip(skip).limit(lim),
    Customer.countDocuments(filter),
  ])
  if (page != null) {
    return res.json({ items, total, page: Number(page), pages: Math.max(1, Math.ceil(total / lim)) })
  }
  res.json(items)
})

// Admin: block / unblock and private notes.
router.patch('/:id', auth, async (req, res) => {
  try {
    const update = {}
    if (typeof req.body.blocked === 'boolean') update.blocked = req.body.blocked
    if (typeof req.body.notes === 'string') update.notes = req.body.notes.slice(0, 2000)
    const customer = await Customer.findByIdAndUpdate(req.params.id, update, { new: true })
    if (!customer) return res.status(404).json({ error: 'Not found' })
    res.json(customer)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

export default router
