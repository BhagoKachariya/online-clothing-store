import mongoose from 'mongoose'

const itemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  name: String,
  image: String,
  colour: String,
  size: String,
  qty: { type: Number, default: 1 },
  unitPrice: Number,
}, { _id: true })

const paymentProofSchema = new mongoose.Schema({
  utr: String,
  screenshotUrl: String,
  screenshotPublicId: String,
  submittedAt: Date,
  rejectedReason: String,
}, { _id: false })

const orderSchema = new mongoose.Schema({
  number: { type: String, required: true, unique: true },
  customerId: mongoose.Schema.Types.ObjectId,
  customerName: String,
  customerEmail: String,
  customerPhone: String,
  items: [itemSchema],
  subtotal: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  couponCode: String,
  shipping: { type: Number, default: 0 },
  tax: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
  status: { type: String, enum: ['awaiting_payment', 'payment_submitted', 'paid', 'packed', 'shipped', 'delivered', 'cancelled', 'refunded'], default: 'awaiting_payment' },
  paymentStatus: { type: String, enum: ['unpaid', 'pending_verification', 'paid', 'refunded'], default: 'unpaid' },
  paymentMethod: String,
  paymentProof: paymentProofSchema,
  address: Object,
  notes: String,
  stockReserved: { type: Boolean, default: false },
  couponApplied: { type: Boolean, default: false },
  cancelledAt: Date,
  timeline: [{ status: String, at: Date, note: String }],
  courier: String,
  trackingNumber: String,
}, { timestamps: true })

export default mongoose.model('Order', orderSchema)
