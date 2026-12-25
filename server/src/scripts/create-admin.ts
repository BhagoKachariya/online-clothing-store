import mongoose from 'mongoose'
import dotenv from 'dotenv'

dotenv.config()

async function createAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD
  if (!email || !password || password.length < 8) throw new Error('Set ADMIN_EMAIL and an ADMIN_PASSWORD of 8+ characters in .env')

  await mongoose.connect(process.env.MONGODB_URI!, { dbName: process.env.MONGODB_DB! })
  const { default: User } = await import('../models/User.js')

  if (await User.findOne({ email })) console.log('Admin user already exists:', email)
  else {
    // The User model hashes the password when saving.
    await User.create({ name: 'Store Owner', email, password, role: 'owner', active: true })
    console.log('Admin user created:', email)
  }
  process.exit(0)
}

createAdmin().catch(err => { console.error(err); process.exit(1) })
