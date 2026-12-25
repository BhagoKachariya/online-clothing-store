import mongoose from 'mongoose'
import dns from 'node:dns'
import fs from 'node:fs'
import path from 'node:path'
import bcrypt from 'bcryptjs'
import { config } from '../config.js'
import Collection from '../models/Collection.js'
import Product from '../models/Product.js'
import Customer from '../models/Customer.js'
import Coupon from '../models/Coupon.js'
import Order from '../models/Order.js'
import Review from '../models/Review.js'
import Setting from '../models/Setting.js'
import User from '../models/User.js'

dns.setServers(['8.8.8.8', '1.1.1.1'])

const SEEDS_DIR = path.resolve(process.cwd(), 'src/seeds/data')

function readJson(file) {
  return JSON.parse(fs.readFileSync(path.join(SEEDS_DIR, file), 'utf8'))
}

async function connectWithRetry() {
  while (true) {
    try {
      if (!config.mongoUri) {
        throw new Error('MONGODB_URI is missing from .env')
      }
      await mongoose.connect(config.mongoUri, {
        dbName: config.mongoDb,
        serverSelectionTimeoutMS: 10000,
      })
      console.log('[db] MongoDB connected for seed')
      break
    } catch (err) {
      console.error('[db] Connection failed:', err.message)
      console.log('[db] Retrying in 5 seconds...')
      await new Promise(resolve => setTimeout(resolve, 5000))
    }
  }
}

async function seed() {
  await connectWithRetry()

  const adminEmail = process.env.ADMIN_EMAIL
  const adminPassword = process.env.ADMIN_PASSWORD

  if (!adminEmail || !adminPassword) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env')
  }

  const collectionsData = readJson('collections.json')
  const productsData = readJson('products.json')
  const customersData = readJson('customers.json')
  const couponsData = readJson('coupons.json')
  const ordersData = readJson('orders.json')
  const reviewsData = readJson('reviews.json')
  const settingsData = readJson('settings.json')
  const bannersData = readJson('banners.json')

  console.log('[seed] Seeding collections...')
  const collectionMap = {}
  for (const c of collectionsData) {
    const doc = await Collection.findOneAndUpdate(
      { title: c.title },
      { $set: c },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )
    collectionMap[c.title] = doc._id
  }
  console.log(`[seed] Collections: ${Object.keys(collectionMap).length}`)

  console.log('[seed] Seeding products...')
  const productMap = {}
  for (const p of productsData) {
    const { image, ...rest } = p
    const product = {
      ...rest,
      collection: collectionMap[p.collection] ?? p.collection,
      images: p.images ?? (image ? [image] : []),
    }
    const doc = await Product.findOneAndUpdate(
      { sku: p.sku },
      { $set: product },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )
    productMap[p.sku] = doc._id
  }
  console.log(`[seed] Products: ${Object.keys(productMap).length}`)

  console.log('[seed] Seeding customers...')
  const customerMap = {}
  for (const c of customersData) {
    const doc = await Customer.findOneAndUpdate(
      { email: c.email },
      { $set: c },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )
    customerMap[c.email] = doc._id
  }
  console.log(`[seed] Customers: ${Object.keys(customerMap).length}`)

  console.log('[seed] Seeding coupons...')
  for (const c of couponsData) {
    await Coupon.findOneAndUpdate(
      { code: c.code },
      { $set: c },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )
  }
  console.log(`[seed] Coupons: ${couponsData.length}`)

  console.log('[seed] Seeding orders...')
  for (const o of ordersData) {
    const customerId = customerMap[o.customerEmail] || null
    const items = o.items.map(item => {
      const productId = productMap[item.productSku] || null
      return {
        productId,
        name: item.name,
        image: item.image,
        colour: item.colour,
        size: item.size,
        qty: item.qty,
        unitPrice: item.unitPrice,
      }
    })
    const orderDoc = {
      number: o.number,
      customerId,
      customerName: o.customerName,
      customerEmail: o.customerEmail,
      customerPhone: o.customerPhone,
      items,
      subtotal: o.subtotal,
      discount: o.discount,
      couponCode: o.couponCode,
      shipping: o.shipping,
      tax: o.tax,
      total: o.total,
      status: o.status,
      paymentStatus: o.paymentStatus,
      paymentMethod: o.paymentMethod,
      address: o.address,
      notes: o.notes,
      timeline: o.timeline,
    }
    await Order.findOneAndUpdate(
      { number: o.number },
      { $set: orderDoc },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )
  }
  console.log(`[seed] Orders: ${ordersData.length}`)

  console.log('[seed] Seeding reviews...')
  for (const r of reviewsData) {
    const productId = productMap[r.productSku] || null
    const reviewDoc = {
      productId,
      productName: r.productName,
      customerName: r.customerName,
      rating: r.rating,
      title: r.title,
      body: r.body,
      status: r.status,
    }
    await Review.findOneAndUpdate(
      { productId, customerName: r.customerName, title: r.title },
      { $set: reviewDoc },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )
  }
  console.log(`[seed] Reviews: ${reviewsData.length}`)

  console.log('[seed] Seeding settings...')
  for (const s of settingsData) {
    await Setting.findOneAndUpdate(
      { key: s.key },
      { $set: s },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )
  }
  console.log(`[seed] Settings: ${settingsData.length}`)

  console.log('[seed] Seeding banners...')
  const slugify = (value) => value.toLowerCase().trim().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  for (const b of bannersData) {
    let value = b.value
    const m = typeof value?.to === 'string' && value.to.match(/^\/collections\/([^/]+)$/)
    if (m) {
      const title = Object.keys(collectionMap).find((t) => slugify(t) === m[1])
      if (title) value = { ...value, to: `/collections/${collectionMap[title]}` }
    }
    await Setting.findOneAndUpdate(
      { key: b.key },
      { $set: { ...b, value } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )
  }
  console.log(`[seed] Banners: ${bannersData.length}`)

  console.log('[seed] Seeding admin user...')
  const hashedPassword = await bcrypt.hash(adminPassword, 10)
  await User.findOneAndUpdate(
    { email: adminEmail.toLowerCase() },
    { $set: { name: 'Store Owner', email: adminEmail.toLowerCase(), password: hashedPassword, role: 'owner', active: true } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  )
  console.log(`[seed] Admin user: ${adminEmail}`)

  await mongoose.disconnect()
  console.log('[seed] Seed complete')
}

seed().catch(err => {
  console.error('[seed] FAILED:', err.message)
  process.exit(1)
})
