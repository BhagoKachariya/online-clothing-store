import express from 'express'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import Customer from '../models/Customer.js'
import Order from '../models/Order.js'
import Wishlist from '../models/Wishlist.js'
import { shopperAuth } from '../middleware/auth.js'
import { rateLimit } from '../middleware/rateLimit.js'
import { config } from '../config.js'

const router = express.Router()
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE = /^[0-9+\-\s]{10,15}$/
const text = (v) => (typeof v === 'string' ? v.trim() : '')

const publicUser = (c) => ({ id: String(c._id), name: c.name, email: c.email, phone: c.phone || '', avatar: c.avatar || undefined })
const session = (c) => ({
  token: jwt.sign({ id: c._id, kind: 'shopper' }, config.jwtSecret, { expiresIn: config.jwtExpiresIn }),
  user: publicUser(c),
})

router.post('/signup', rateLimit(10), async (req, res) => {
  try {
    const name = text(req.body.name), email = text(req.body.email).toLowerCase(), phone = text(req.body.phone)
    const password = String(req.body.password ?? '')
    if (name.length < 2 || !EMAIL.test(email) || !PHONE.test(phone)) return res.status(400).json({ error: 'Check your name, email and phone number.' })
    if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' })
    let customer = await Customer.findOne({ email }).select('+passwordHash')
    if (customer?.blocked) return res.status(403).json({ error: 'This account cannot be used. Please contact support.' })
    if (customer?.passwordHash) return res.status(400).json({ error: 'An account with this email already exists. Please sign in instead.' })
    customer ??= new Customer({ email })
    Object.assign(customer, { name, phone, passwordHash: await bcrypt.hash(password, 10) })
    await customer.save()
    res.status(201).json(session(customer))
  } catch (err) { res.status(400).json({ error: err.message }) }
})

router.post('/login', rateLimit(20), async (req, res) => {
  try {
    const customer = await Customer.findOne({ email: text(req.body.email).toLowerCase() }).select('+passwordHash')
    const ok = customer?.passwordHash && !customer.blocked && await bcrypt.compare(String(req.body.password ?? ''), customer.passwordHash)
    if (!ok) return res.status(401).json({ error: 'Invalid email or password.' })
    res.json(session(customer))
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.get('/me', shopperAuth, (req, res) => res.json(publicUser(req.shopper)))

router.patch('/me', shopperAuth, async (req, res) => {
  try {
    const c = req.shopper
    const name = text(req.body.name), email = text(req.body.email).toLowerCase(), phone = text(req.body.phone)
    const avatar = text(req.body.avatar)
    if (name.length < 2 || !EMAIL.test(email) || (phone && !PHONE.test(phone))) return res.status(400).json({ error: 'Check your name, email and phone number.' })
    if (avatar && (!avatar.startsWith('data:image/') || avatar.length > 500000)) return res.status(400).json({ error: 'Profile photo is too large.' })
    if (email !== c.email) {
      if (await Customer.exists({ email, _id: { $ne: c._id } }) || await Wishlist.exists({ email })) {
        return res.status(400).json({ error: 'This email address is already in use.' })
      }
      await Wishlist.updateOne({ email: c.email }, { email })
    }
    Object.assign(c, { name, email, phone, avatar })
    await c.save()
    res.json(publicUser(c))
  } catch (err) { res.status(400).json({ error: err.message }) }
})

router.post('/password', shopperAuth, rateLimit(10), async (req, res) => {
  try {
    const c = await Customer.findById(req.shopper._id).select('+passwordHash')
    const next = String(req.body.newPassword ?? '')
    if (!await bcrypt.compare(String(req.body.currentPassword ?? ''), c.passwordHash)) return res.status(400).json({ error: 'Current password is incorrect.' })
    if (next.length < 8) return res.status(400).json({ error: 'New password must be at least 8 characters.' })
    c.passwordHash = await bcrypt.hash(next, 10)
    await c.save()
    res.json({ ok: true })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.get('/orders', shopperAuth, async (req, res) => {
  try { res.json(await Order.find({ customerId: req.shopper._id }).sort({ createdAt: -1 }).select('-notes')) }
  catch (err) { res.status(500).json({ error: err.message }) }
})

export default router
