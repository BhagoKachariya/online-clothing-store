import mongoose from 'mongoose'

const couponSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  type: { type: String, enum: ['percent', 'fixed'], required: true },
  value: { type: Number, required: true },
  minSpend: { type: Number, default: 0 },
  usageLimit: { type: Number, default: 0 },
  used: { type: Number, default: 0 },
  active: { type: Boolean, default: true },
  startsAt: Date,
  expiresAt: Date,
}, { timestamps: true })

export default mongoose.model('Coupon', couponSchema)
