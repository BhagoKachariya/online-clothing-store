import express from 'express'
import mongoose from 'mongoose'
import Order from '../models/Order.js'
import Product from '../models/Product.js'
import Coupon from '../models/Coupon.js'
import Setting from '../models/Setting.js'
import Customer from '../models/Customer.js'
import { auth, optionalAdmin, optionalShopper } from '../middleware/auth.js'
import { rateLimit } from '../middleware/rateLimit.js'
import { takeStock, returnStock } from '../services/stock.js'
import { config } from '../config.js'
import crypto from 'node:crypto'

const router = express.Router()

const accessToken = (id) => crypto.createHmac('sha256', config.jwtSecret).update(`order:${id}`).digest('hex')

const ORDER_FLOW = {
  awaiting_payment: ['payment_submitted', 'cancelled'],
  payment_submitted: ['paid', 'awaiting_payment', 'cancelled'],
  pending: ['confirmed', 'cancelled'],
  confirmed: ['packed', 'cancelled', 'refunded'],
  paid: ['packed', 'cancelled', 'refunded'],
  packed: ['shipped', 'cancelled', 'refunded'],
  shipped: ['delivered', 'refunded'],
  delivered: ['refunded'],
  cancelled: [],
  refunded: [],
}

const readSetting = async (key, fallback) => (await Setting.findOne({ key }))?.value ?? fallback

const autoCancelExpired = async () => {
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000)
  const expired = await Order.find({ status: 'awaiting_payment', createdAt: { $lt: cutoff } })
  for (const order of expired) {
    const current = await Order.findOneAndUpdate({ _id: order._id, status: 'awaiting_payment' }, { status: 'cancelled', cancelledAt: new Date(), $push: { timeline: { status: 'cancelled', at: new Date(), note: 'Auto-cancelled after 24 hours without payment' } } }, { new: true })
    if (!current) continue
    if (current.stockReserved) await returnStock(current.items)
    if (current.couponCode && current.couponApplied) await Coupon.updateOne({ code: current.couponCode, used: { $gt: 0 } }, { $inc: { used: -1 } })
    await Customer.updateOne({ email: current.customerEmail, orderCount: { $gt: 0 } }, { $inc: { orderCount: -1, totalSpent: -current.total } })
  }
}

router.get('/', auth, async (req, res) => {
  await autoCancelExpired()
  try {
    const { status, payment, page, limit } = req.query
    const filter = {}
    if (status) filter.status = status
    if (payment) filter.paymentStatus = payment
    const lim = Number(limit || 50)
    const skip = page != null ? (Number(page) - 1) * lim : 0
    const [items, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(lim),
      Order.countDocuments(filter),
    ])
    if (page != null) {
      return res.json({ items, total, page: Number(page), pages: Math.max(1, Math.ceil(total / lim)) })
    }
    res.json(items)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/:id', optionalAdmin, optionalShopper, async (req, res) => {
  await autoCancelExpired()
  try {
    const order = await Order.findById(req.params.id)
    const given = Buffer.from(String(req.query.t ?? ''))
    const expected = Buffer.from(accessToken(req.params.id))
    const allowed = order && (req.user
      || (req.shopper && String(order.customerId) === String(req.shopper._id))
      || (given.length === expected.length && crypto.timingSafeEqual(given, expected)))
    if (!allowed) return res.status(404).json({ error: 'Order not found' })
    const out = order.toJSON()
    if (!req.user) delete out.notes
    res.json(out)
  } catch {
    res.status(404).json({ error: 'Order not found' })
  }
})

router.post('/', rateLimit(30), optionalShopper, async (req, res) => {
  const taken = []
  let couponTaken = null
  let saved = false
  try {
    const { items, address, email, paymentMethod, couponCode } = req.body
    if (!Array.isArray(items) || !items.length || items.length > 50) return res.status(400).json({ error: 'Cart is empty' })
    const buyer = String(email ?? '').trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(buyer)) return res.status(400).json({ error: 'Enter a valid email address.' })
    if (['fullName', 'phone', 'line1', 'city', 'state', 'pincode'].some((k) => !String(address?.[k] ?? '').trim())) {
      return res.status(400).json({ error: 'Complete your shipping address.' })
    }
    const methods = await readSetting('paymentMethods', ['UPI', 'Cash on Delivery'])
    if (!methods.includes(paymentMethod)) return res.status(400).json({ error: 'Choose a payment method.' })
    if (await Customer.exists({ email: req.shopper?.email ?? buyer, blocked: true })) {
      return res.status(403).json({ error: 'We cannot accept this order. Please contact support.' })
    }

    const ids = items.map((it) => String(it.productId ?? ''))
    const validIds = ids.filter((id) => mongoose.isValidObjectId(id))
    const products = validIds.length ? await Product.find({ _id: { $in: validIds } }) : []
    const byId = new Map(products.map((p) => [String(p._id), p]))

    let subtotal = 0
    const orderItems = []
    for (let i = 0; i < items.length; i++) {
      const it = items[i]
      const qty = Math.min(20, Math.max(1, Math.floor(Number(it.qty) || 1)))
      const product = byId.get(ids[i])
      if (!product) {
        const label = it.name ? `"${it.name}"` : 'An item'
        return res.status(400).json({ error: `${label} in your cart is no longer available. Please remove it from your cart and try again.`, code: 'PRODUCT_UNAVAILABLE', productId: it.productId })
      }
      if (product.status && product.status !== 'active') {
        return res.status(400).json({ error: `"${product.name}" is no longer available. Please remove it from your cart and try again.`, code: 'PRODUCT_UNAVAILABLE', productId: it.productId })
      }
      const unitPrice = Number(product.price) || 0
      if (!unitPrice) return res.status(400).json({ error: `"${product.name}" does not have a valid price.`, code: 'PRODUCT_UNAVAILABLE', productId: it.productId })
      subtotal += unitPrice * qty
      orderItems.push({ productId: product._id, name: product.name, image: product.images?.[0] ?? '', colour: it.colour ?? '', size: it.size ?? '', qty, unitPrice })
    }

    let discount = 0
    let appliedCoupon = null
    if (couponCode) {
      const coupon = await Coupon.findOne({ code: String(couponCode).toUpperCase() })
      if (coupon) {
        const now = new Date()
        const active = coupon.active && (!coupon.startsAt || now >= new Date(coupon.startsAt)) && (!coupon.expiresAt || now <= new Date(coupon.expiresAt)) && (!coupon.usageLimit || coupon.used < coupon.usageLimit) && subtotal >= (coupon.minSpend ?? 0)
        if (active) {
          discount = coupon.type === 'percent' ? Math.round((subtotal * coupon.value) / 100) : Math.min(coupon.value, subtotal)
          appliedCoupon = coupon
        }
      }
    }

    const freeThreshold = Number(await readSetting('freeShippingThreshold', 1999))
    const shippingFee = Number(await readSetting('shippingFee', 99))
    const taxRate = Number(await readSetting('taxRate', 5))
    const shipping = subtotal - discount >= freeThreshold ? 0 : shippingFee
    const tax = Math.round((subtotal - discount) * taxRate / 100)
    const total = Math.max(0, subtotal - discount + shipping + tax)

    for (const line of orderItems) {
      if (!await takeStock(line, byId.get(String(line.productId)).variants.length > 0)) {
        await returnStock(taken)
        return res.status(409).json({ error: `Not enough stock for "${line.name}". Please lower the quantity or remove it.`, code: 'OUT_OF_STOCK' })
      }
      taken.push(line)
    }
    if (appliedCoupon) {
      const claimed = await Coupon.updateOne(appliedCoupon.usageLimit ? { _id: appliedCoupon._id, used: { $lt: appliedCoupon.usageLimit } } : { _id: appliedCoupon._id }, { $inc: { used: 1 } })
      if (!claimed.modifiedCount) {
        await returnStock(taken)
        return res.status(409).json({ error: 'This coupon has reached its usage limit.' })
      }
      couponTaken = appliedCoupon._id
    }

    const nextNumber = async () => {
      const existing = await Order.find({}, { number: 1 }).lean()
      const max = existing.reduce((m, d) => Math.max(m, Number(String(d.number ?? '').match(/(\d+)\s*$/)?.[1] ?? 0)), 0)
      return `ORD-${String(max + 1).padStart(4, '0')}`
    }

    const isCod = paymentMethod === 'Cash on Delivery'
    const status = isCod ? 'pending' : 'awaiting_payment'
    const paymentStatus = isCod ? 'unpaid' : 'unpaid'

    const order = new Order({
      number: await nextNumber(),
      customerId: req.shopper?._id,
      stockReserved: true,
      couponApplied: Boolean(appliedCoupon),
      customerEmail: buyer,
      customerName: address?.fullName,
      customerPhone: address?.phone,
      items: orderItems,
      subtotal,
      discount,
      couponCode: appliedCoupon?.code,
      shipping,
      tax,
      total,
      status,
      paymentStatus,
      paymentMethod,
      address,
      timeline: [{ status, at: new Date(), note: isCod ? 'Order placed (COD)' : 'Order placed, awaiting UPI payment' }],
    })
    for (let attempt = 0; ; attempt++) {
      try { await order.save(); break } catch (err) {
        if (err.code !== 11000 || attempt >= 5) throw err
        order.number = await nextNumber()
      }
    }
    saved = true

    const filter = req.shopper ? { _id: req.shopper._id } : { email: buyer }
    await Customer.updateOne(filter, { $inc: { orderCount: 1, totalSpent: order.total }, $setOnInsert: { email: buyer, name: String(address.fullName).trim(), phone: String(address.phone).trim() } }, { upsert: true })
    res.status(201).json({ orderId: order._id, number: order.number, accessToken: accessToken(order._id) })
  } catch (err) {
    if (!saved) {
      await returnStock(taken)
      if (couponTaken) await Coupon.updateOne({ _id: couponTaken }, { $inc: { used: -1 } })
    }
    res.status(400).json({ error: err.message })
  }
})

// shopper submits UPI payment proof
router.post('/:id/payment-proof', optionalShopper, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
    if (!order) return res.status(404).json({ error: 'Order not found' })
    const given = Buffer.from(String(req.query.t ?? ''))
    const expected = Buffer.from(accessToken(req.params.id))
    const allowed = req.user || (req.shopper && String(order.customerId) === String(req.shopper._id)) || (given.length === expected.length && crypto.timingSafeEqual(given, expected))
    if (!allowed) return res.status(404).json({ error: 'Order not found' })
    if (order.status !== 'awaiting_payment' && order.status !== 'payment_submitted') return res.status(400).json({ error: 'This order is not awaiting payment.' })
    if (order.status === 'payment_submitted') return res.status(400).json({ error: 'Payment proof already submitted.' })
    const utr = String(req.body?.utr ?? '').trim()
    if (!/^\d{12}$/.test(utr)) return res.status(400).json({ error: 'Enter a valid 12-digit UTR number.' })
    const duplicate = await Order.findOne({ 'paymentProof.utr': utr, _id: { $ne: order._id } })
    if (duplicate) return res.status(409).json({ error: 'This UTR has already been used.' })
    order.paymentProof = { utr, screenshotUrl: req.body?.screenshotUrl, screenshotPublicId: req.body?.screenshotPublicId, submittedAt: new Date() }
    order.status = 'payment_submitted'
    order.paymentStatus = 'pending_verification'
    order.timeline.push({ status: 'payment_submitted', at: new Date(), note: 'Payment proof submitted' })
    await order.save()
    res.json(order)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

// admin approve payment
router.patch('/:id/approve-payment', auth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
    if (!order || order.status !== 'payment_submitted') return res.status(400).json({ error: 'No payment to approve.' })
    order.status = 'paid'
    order.paymentStatus = 'paid'
    order.paymentProof = { ...order.paymentProof, rejectedReason: undefined }
    order.timeline.push({ status: 'paid', at: new Date(), note: 'Payment approved' })
    await order.save()
    res.json(order)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// admin reject payment
router.patch('/:id/reject-payment', auth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
    if (!order || order.status !== 'payment_submitted') return res.status(400).json({ error: 'No payment to reject.' })
    const reason = String(req.body?.reason ?? '').trim().slice(0, 500)
    order.status = 'awaiting_payment'
    order.paymentStatus = 'unpaid'
    if (order.paymentProof) order.paymentProof.rejectedReason = reason
    order.timeline.push({ status: 'awaiting_payment', at: new Date(), note: reason ? `Payment rejected: ${reason}` : 'Payment rejected' })
    await order.save()
    res.json(order)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// admin ship with courier/tracking
router.patch('/:id/ship', auth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
    if (!order || !['paid', 'packed'].includes(order.status)) return res.status(400).json({ error: 'Order is not ready to ship.' })
    const courier = String(req.body?.courier ?? '').trim()
    const trackingNumber = String(req.body?.trackingNumber ?? '').trim()
    order.status = 'shipped'
    order.courier = courier
    order.trackingNumber = trackingNumber
    order.timeline.push({ status: 'shipped', at: new Date(), note: trackingNumber ? `Shipped via ${courier} · ${trackingNumber}` : 'Shipped' })
    await order.save()
    res.json(order)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.patch('/:id/status', auth, async (req, res) => {
  try {
    const { status, note } = req.body
    const current = await Order.findById(req.params.id)
    if (!current) return res.status(404).json({ error: 'Not found' })
    if (!ORDER_FLOW[current.status]?.includes(status)) {
      return res.status(400).json({ error: `An order cannot move from ${current.status} to ${status}.` })
    }
    const update = { status, $push: { timeline: { status, at: new Date(), note } } }
    if (status === 'paid') update.paymentStatus = 'paid'
    if (status === 'refunded') update.paymentStatus = 'refunded'
    const order = await Order.findOneAndUpdate({ _id: current._id, status: current.status }, update, { new: true })
    if (!order) return res.status(409).json({ error: 'This order was just changed. Please refresh.' })

    if (status === 'cancelled' || status === 'refunded') {
      if (current.stockReserved && ['awaiting_payment', 'payment_submitted', 'pending', 'confirmed', 'paid', 'packed'].includes(current.status)) {
        await returnStock(current.items)
        if (current.couponCode && current.couponApplied) await Coupon.updateOne({ code: current.couponCode, used: { $gt: 0 } }, { $inc: { used: -1 } })
      }
      await Customer.updateOne({ email: current.customerEmail, orderCount: { $gt: 0 } }, { $inc: { orderCount: -1, totalSpent: -current.total } })
    }
    if (status === 'packed' && current.status === 'paid') {
      // no stock changes
    }
    res.json(order)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.patch('/:id/notes', auth, async (req, res) => {
  try {
    const order = await Order.findByIdAndUpdate(req.params.id, { notes: String(req.body.notes ?? '').slice(0, 2000) }, { new: true })
    if (!order) return res.status(404).json({ error: 'Not found' })
    res.json(order)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

export default router
