import mongoose from 'mongoose'

const customerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, lowercase: true },
  phone: { type: String, default: '' },
  addresses: [Object],
  totalSpent: { type: Number, default: 0 },
  orderCount: { type: Number, default: 0 },
  blocked: { type: Boolean, default: false },
  notes: { type: String, default: '' },
  avatar: String,
  passwordHash: { type: String, select: false },
}, { timestamps: true })

customerSchema.set('toJSON', { transform: (_doc, out) => { delete out.passwordHash; return out } })

export default mongoose.model('Customer', customerSchema)
