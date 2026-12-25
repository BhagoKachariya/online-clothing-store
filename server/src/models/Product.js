import mongoose from 'mongoose'

const variantSchema = new mongoose.Schema({
  colour: { type: String, required: true },
  size: { type: String, required: true },
  stock: { type: Number, default: 0 },
}, { _id: true })

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  category: { type: String, required: true },
  collection: { type: String, required: true },
  price: { type: Number, required: true },
  compareAt: { type: Number },
  description: { type: String, default: '' },
  fabric: { type: String, default: '' },
  images: [{ type: String }],
  colours: [{ type: String }],
  sizes: [{ type: String }],
  variants: [variantSchema],
  stock: { type: Number, default: 0 },
  inStock: { type: Boolean, default: true },
  tags: [{ type: String }],
  bestSeller: { type: Boolean, default: false },
  status: { type: String, enum: ['active', 'draft'], default: 'active' },
  sku: { type: String, default: '' },
}, { timestamps: true })

export default mongoose.model('Product', productSchema)
