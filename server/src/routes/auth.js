import express from 'express'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import User from '../models/User.js'
import { config } from '../config.js'
import { auth } from '../middleware/auth.js'
import { rateLimit } from '../middleware/rateLimit.js'

const router = express.Router()

router.post('/login', rateLimit(20), async (req, res) => {
  try {
    const { email, password } = req.body
    const user = await User.findOne({ email: email.toLowerCase(), active: true })
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ error: 'Invalid email or password' })
    }
    const token = jwt.sign({ id: user._id, email: user.email, role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn })
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Only a signed-in owner can create admin users. Create the first one with `npm run create-admin`.
router.post('/register', auth, async (req, res) => {
  try {
    if (req.user.role !== 'owner') return res.status(403).json({ error: 'Only the owner can add admin users' })
    const { name, email, password, role } = req.body
    if (await User.findOne({ email: email.toLowerCase() })) {
      return res.status(400).json({ error: 'Email already registered' })
    }
    const user = new User({ name, email: email.toLowerCase(), password, role: role || 'admin' })
    await user.save()
    const token = jwt.sign({ id: user._id, email: user.email, role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn })
    res.status(201).json({ token, user: { id: user._id, name, email, role } })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router
