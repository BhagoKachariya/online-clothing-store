import mongoose from 'mongoose'

const wishlistSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  items: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
}, { timestamps: true })

export default mongoose.model('Wishlist', wishlistSchema)