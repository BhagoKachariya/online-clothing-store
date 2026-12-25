import express from 'express'
import mongoose from 'mongoose'
import Wishlist from '../models/Wishlist.js'
import { shopperAuth } from '../middleware/auth.js'

const router = express.Router()
// The wishlist always belongs to the signed-in shopper, never to an email sent by the client.
router.use(shopperAuth)

const toId = (value) => String(value ?? '')

router.get('/', async (req, res) => {
  try {
    const email = req.shopper.email
    const doc = await Wishlist.findOne({ email }).lean()
    res.json(doc?.items ?? [])
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.post('/', async (req, res) => {
  try {
    const email = req.shopper.email
    const productId = toId(req.body?.productId)
    if (!mongoose.Types.ObjectId.isValid(productId)) return res.status(400).json({ error: 'Invalid product id' })
    const doc = await Wishlist.findOneAndUpdate(
      { email },
      { $addToSet: { items: productId } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).lean()
    res.json(doc?.items ?? [])
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.delete('/', async (req, res) => {
  try {
    const email = req.shopper.email
    const productId = toId(req.body?.productId)
    if (!mongoose.Types.ObjectId.isValid(productId)) return res.status(400).json({ error: 'Invalid product id' })
    const doc = await Wishlist.findOneAndUpdate(
      { email },
      { $pull: { items: productId } },
      { new: true },
    ).lean()
    res.json(doc?.items ?? [])
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

export default router