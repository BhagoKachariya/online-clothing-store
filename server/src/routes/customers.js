import express from 'express'
import Customer from '../models/Customer.js'
import { auth } from '../middleware/auth.js'

const router = express.Router()

router.get('/', auth, async (req, res) => {
  const customers = await Customer.find().sort({ createdAt: -1 })
  res.json(customers)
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
