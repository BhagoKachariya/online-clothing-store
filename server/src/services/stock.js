import Product from '../models/Product.js'

/** Takes stock only if enough is left, so two buyers cannot take the last piece. */
export async function takeStock({ productId, colour, size, qty }, hasVariants) {
  const filter = hasVariants
    ? { _id: productId, variants: { $elemMatch: { colour, size, stock: { $gte: qty } } } }
    : { _id: productId, stock: { $gte: qty } }
  const inc = hasVariants ? { stock: -qty, 'variants.$.stock': -qty } : { stock: -qty }
  const result = await Product.updateOne(filter, { $inc: inc })
  if (result.modifiedCount) await Product.updateOne({ _id: productId, stock: { $lte: 0 } }, { inStock: false })
  return result.modifiedCount === 1
}

export async function returnStock(items) {
  for (const { productId, colour, size, qty } of items) {
    const variant = await Product.updateOne(
      { _id: productId, variants: { $elemMatch: { colour, size } } },
      { $inc: { stock: qty, 'variants.$.stock': qty }, inStock: true },
    )
    if (!variant.matchedCount) await Product.updateOne({ _id: productId }, { $inc: { stock: qty }, inStock: true })
  }
}
