async function up(db) {
  await db.collection('products').createIndex({ name: 1 })
  await db.collection('products').createIndex({ category: 1 })
  await db.collection('products').createIndex({ collection: 1 })
  await db.collection('products').createIndex({ sku: 1 })
  await db.collection('products').createIndex({ status: 1 })
  await db.collection('products').createIndex({ bestSeller: 1 })

  await db.collection('collections').createIndex({ order: 1 })
  await db.collection('collections').createIndex({ visible: 1 })

  await db.collection('settings').createIndex({ key: 1 }, { unique: true })

  await db.collection('users').createIndex({ email: 1 }, { unique: true })
  await db.collection('customers').createIndex({ email: 1 })
  await db.collection('coupons').createIndex({ code: 1 }, { unique: true })
  await db.collection('coupons').createIndex({ active: 1 })
  await db.collection('orders').createIndex({ number: 1 }, { unique: true })
  await db.collection('orders').createIndex({ customerId: 1 })
  await db.collection('orders').createIndex({ status: 1 })
  await db.collection('orders').createIndex({ paymentStatus: 1 })
  await db.collection('reviews').createIndex({ productId: 1 })
  await db.collection('reviews').createIndex({ status: 1 })

  console.log('[migration] indexes created')
}

export { up }
