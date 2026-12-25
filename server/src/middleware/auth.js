import jwt from 'jsonwebtoken'
import { config } from '../config.js'
import User from '../models/User.js'
import Customer from '../models/Customer.js'

function decode(req) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) return null
  try { return jwt.verify(header.slice(7), config.jwtSecret) } catch { return null }
}

async function adminFrom(req) {
  const token = decode(req)
  if (!token || token.kind === 'shopper' || !token.id) return null
  const user = await User.findOne({ _id: token.id, active: true })
  return user ? { id: String(user._id), email: user.email, role: user.role } : null
}

async function shopperFrom(req) {
  const token = decode(req)
  if (token?.kind !== 'shopper') return null
  return Customer.findOne({ _id: token.id, blocked: { $ne: true } })
}

const guard = (load, key, required) => async (req, res, next) => {
  try {
    req[key] = await load(req)
    if (required && !req[key]) return res.status(401).json({ error: 'Please sign in again.' })
    next()
  } catch (err) { next(err) }
}

/** Admin panel users only. Shopper tokens are rejected. */
export const auth = guard(adminFrom, 'user', true)
export const optionalAdmin = guard(adminFrom, 'user', false)
export const shopperAuth = guard(shopperFrom, 'shopper', true)
export const optionalShopper = guard(shopperFrom, 'shopper', false)
