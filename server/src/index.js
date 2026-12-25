import express from 'express'
import cors from 'cors'
import mongoose from 'mongoose'
import dns from 'node:dns'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { config } from './config.js'

import authRoutes from './routes/auth.js'
import productRoutes from './routes/products.js'
import collectionRoutes from './routes/collections.js'
import orderRoutes from './routes/orders.js'
import customerRoutes from './routes/customers.js'
import couponRoutes from './routes/coupons.js'
import reviewRoutes from './routes/reviews.js'
import settingRoutes from './routes/settings.js'
import homeRoutes from './routes/home.js'
import wishlistRoutes from './routes/wishlist.js'
import accountRoutes from './routes/account.js'
import uploadRoutes from './routes/upload.js'
dns.setServers(['8.8.8.8', '1.1.1.1'])
const app = express()

app.use(cors({ origin: config.clientOrigin, credentials: true }))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

app.use('/api/auth', authRoutes)
app.use('/api/account', accountRoutes)
app.use('/api/products', productRoutes)
app.use('/api/collections', collectionRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/customers', customerRoutes)
app.use('/api/coupons', couponRoutes)
app.use('/api/reviews', reviewRoutes)
app.use('/api/settings', settingRoutes)
app.use('/api/home', homeRoutes)
app.use('/api/wishlist', wishlistRoutes)
app.use('/api/upload', uploadRoutes)
app.use('/uploads', express.static(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'uploads')))

app.get('/api/health', (req, res) => res.json({ ok: true }))

app.use((err, _req, res, _next) => {
  res.status(err.status || 500).json({ error: err.message || 'Request failed' })
})

let dbConnected = false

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

      dbConnected = true

      console.log('[db] MongoDB Atlas connected successfully!')
      break

    } catch (err) {
      dbConnected = false

      console.error('[db] Connection failed:', err.message)

      console.log('[db] Retrying in 5 seconds...')

      await new Promise(resolve => setTimeout(resolve, 5000))
    }
  }
}

async function startServer() {
  await connectWithRetry()

  app.listen(config.port, () => {
    console.log(`[server] listening on :${config.port} (db:connected)`)
  })
}

startServer()
