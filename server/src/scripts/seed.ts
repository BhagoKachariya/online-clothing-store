import mongoose from 'mongoose'
import dotenv from 'dotenv'
import Product from '../models/Product'
import Collection from '../models/Collection'

dotenv.config()

const SIZES = ['XS', 'S', 'M', 'L', 'XL']

const collections = [
  { title: 'Tops', description: 'Shirts, blouses, knitwear and co-ords in soft, breathable fabrics.', order: 0, visible: true },
  { title: 'Dresses', description: 'Linen shirt dresses, knit midis and easy wrap silhouettes.', order: 1, visible: true },
  { title: 'Jackets', description: 'Blazers, utility jackets and cardigans for effortless layering.', order: 2, visible: true },
  { title: 'Kurtas', description: 'Everyday block prints and relaxed silhouettes in pure cotton.', order: 3, visible: true },
]

const products = [
  {
    name: 'Powder Blue Linen Shirt',
    category: 'Shirts',
    collection: 'Tops',
    price: 1899,
    compareAt: 2399,
    description: 'A relaxed button-down shirt in breathable powder-blue linen with a band collar, roll-up sleeves and a curved hem. Perfect for warm days and effortless layering.',
    fabric: '100% European flax linen',
    colour: 'Powder Blue',
    colours: ['Powder Blue'],
    sizes: SIZES,
    variants: SIZES.map((s, i) => ({ colour: 'Powder Blue', size: s, stock: [8, 12, 15, 11, 7][i] })),
    stock: 53,
    inStock: true,
    tags: ['linen', 'shirt', 'everyday'],
    bestSeller: true,
    status: 'active',
    sku: 'AUR-001',
    image: '/images/p1-1.jpg',
  },
  {
    name: 'Oat Linen Shirt Dress',
    category: 'Dresses',
    collection: 'Dresses',
    price: 2899,
    compareAt: 3499,
    description: 'An easy midi shirt dress in warm oat linen with chest pockets, a self-tie waist and side slits. Wear it belted or loose for a relaxed silhouette.',
    fabric: '100% linen',
    colour: 'Oatmeal',
    colours: ['Oatmeal'],
    sizes: SIZES,
    variants: SIZES.map((s, i) => ({ colour: 'Oatmeal', size: s, stock: [6, 10, 13, 9, 5][i] })),
    stock: 43,
    inStock: true,
    tags: ['linen', 'dress', 'midi'],
    bestSeller: true,
    status: 'active',
    sku: 'AUR-002',
    image: '/images/p2-1.jpg',
  },
  {
    name: 'Sage Linen Shirt',
    category: 'Shirts',
    collection: 'Tops',
    price: 1999,
    compareAt: 2499,
    description: 'A soft sage linen shirt with a classic collar and relaxed fit, made for warm days and effortless layering. Natural breathability with a refined drape.',
    fabric: '100% linen',
    colour: 'Sage Green',
    colours: ['Sage Green'],
    sizes: SIZES,
    variants: SIZES.map((s, i) => ({ colour: 'Sage Green', size: s, stock: [10, 14, 12, 9, 5][i] })),
    stock: 50,
    inStock: true,
    tags: ['linen', 'shirt', 'workwear'],
    bestSeller: false,
    status: 'active',
    sku: 'AUR-003',
    image: '/images/p3-1.jpg',
  },
  {
    name: 'Sage Linen Waistcoat Set',
    category: 'Co-ord Sets',
    collection: 'Tops',
    price: 4299,
    compareAt: 4999,
    description: 'A tailored sage waistcoat with a button front and matching wide-leg trousers for an effortlessly polished co-ord. Wear together or mix with separates.',
    fabric: 'Linen blend',
    colour: 'Sage Green',
    colours: ['Sage Green'],
    sizes: SIZES,
    variants: SIZES.map((s, i) => ({ colour: 'Sage Green', size: s, stock: [6, 9, 10, 7, 4][i] })),
    stock: 36,
    inStock: true,
    tags: ['linen', 'co-ord', 'waistcoat'],
    bestSeller: false,
    status: 'active',
    sku: 'AUR-004',
    image: '/images/p4-1.jpg',
  },
  {
    name: 'Blush Linen Co-ord Set',
    category: 'Co-ord Sets',
    collection: 'Tops',
    price: 4499,
    compareAt: 5299,
    description: 'A blush-pink linen shirt and wide-leg trouser set with a relaxed drape and tonal buttons. Soft pastel elegance for daytime and evening.',
    fabric: '100% linen',
    colour: 'Blush Pink',
    colours: ['Blush Pink'],
    sizes: SIZES,
    variants: SIZES.map((s, i) => ({ colour: 'Blush Pink', size: s, stock: [7, 11, 12, 8, 5][i] })),
    stock: 43,
    inStock: true,
    tags: ['linen', 'co-ord', 'pastel'],
    bestSeller: false,
    status: 'active',
    sku: 'AUR-005',
    image: '/images/p5-1.jpg',
  },
  {
    name: 'Rust Ribbed Knit Sweater',
    category: 'Knitwear',
    collection: 'Tops',
    price: 2499,
    compareAt: 2999,
    description: 'A chunky rib-knit crewneck sweater in warm rust, softly structured for cooler days. Dropped shoulders and a cosy, relaxed fit.',
    fabric: 'Cotton-wool blend',
    colour: 'Rust Brown',
    colours: ['Rust Brown'],
    sizes: SIZES,
    variants: SIZES.map((s, i) => ({ colour: 'Rust Brown', size: s, stock: [9, 13, 14, 10, 6][i] })),
    stock: 52,
    inStock: true,
    tags: ['knitwear', 'sweater', 'winter'],
    bestSeller: true,
    status: 'active',
    sku: 'AUR-006',
    image: '/images/p6-1.jpg',
  },
  {
    name: 'Olive Utility Jacket',
    category: 'Jackets',
    collection: 'Jackets',
    price: 3299,
    compareAt: 3899,
    description: 'An olive utility jacket with flap chest pockets, a button front and a relaxed shirt-jacket fit. A versatile layering piece for every season.',
    fabric: 'Cotton twill',
    colour: 'Olive Green',
    colours: ['Olive Green'],
    sizes: SIZES,
    variants: SIZES.map((s, i) => ({ colour: 'Olive Green', size: s, stock: [9, 13, 14, 10, 6][i] })),
    stock: 52,
    inStock: true,
    tags: ['jacket', 'utility', 'layering'],
    bestSeller: false,
    status: 'active',
    sku: 'AUR-007',
    image: '/images/p7-1.jpg',
  },
  {
    name: 'Charcoal Tailored Blazer',
    category: 'Blazers',
    collection: 'Jackets',
    price: 4999,
    compareAt: 5999,
    description: 'A sharp charcoal-grey blazer with notch lapels, a single button and a tailored straight fit. Sharp tailoring for workwear and occasion dressing.',
    fabric: 'Wool blend',
    colour: 'Charcoal',
    colours: ['Charcoal'],
    sizes: SIZES,
    variants: SIZES.map((s, i) => ({ colour: 'Charcoal', size: s, stock: [5, 8, 9, 6, 3][i] })),
    stock: 31,
    inStock: true,
    tags: ['blazer', 'tailored', 'workwear'],
    bestSeller: false,
    status: 'active',
    sku: 'AUR-008',
    image: '/images/p8-1.jpg',
  },
  {
    name: 'Terracotta Linen Blazer',
    category: 'Blazers',
    collection: 'Jackets',
    price: 4299,
    compareAt: 4999,
    description: 'A relaxed terracotta blazer with notch lapels and patch pockets, cut for warm-weather tailoring. Lightweight and breathable linen blend.',
    fabric: 'Linen blend',
    colour: 'Terracotta',
    colours: ['Terracotta'],
    sizes: SIZES,
    variants: SIZES.map((s, i) => ({ colour: 'Terracotta', size: s, stock: [7, 10, 12, 8, 4][i] })),
    stock: 41,
    inStock: true,
    tags: ['blazer', 'linen', 'tailored'],
    bestSeller: false,
    status: 'active',
    sku: 'AUR-009',
    image: '/images/p9-1.jpg',
  },
  {
    name: 'Cream Ribbed Knit Sweater',
    category: 'Knitwear',
    collection: 'Tops',
    price: 2299,
    compareAt: 2799,
    description: 'A cosy cream ribbed crewneck sweater with dropped shoulders and a slouchy fit. Neutral tone that pairs with everything in your wardrobe.',
    fabric: 'Cotton-wool blend',
    colour: 'Ivory',
    colours: ['Ivory'],
    sizes: SIZES,
    variants: SIZES.map((s, i) => ({ colour: 'Ivory', size: s, stock: [8, 11, 13, 9, 5][i] })),
    stock: 46,
    inStock: true,
    tags: ['knitwear', 'sweater', 'neutral'],
    bestSeller: true,
    status: 'active',
    sku: 'AUR-010',
    image: '/images/p10-1.jpg',
  },
]


async function connectWithRetry(maxRetries = 5) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`[db] Connecting to MongoDB (attempt ${attempt}/${maxRetries})...`);

      await mongoose.connect(process.env.MONGODB_URI!, {
        dbName: process.env.MONGODB_DB!,
        serverSelectionTimeoutMS: 15000,
      });

      console.log('[db] MongoDB Atlas connected successfully!');
      return;
    } catch (error: any) {
      console.error('[db] Connection failed:', error.message);

      if (attempt === maxRetries) {
        throw error;
      }

      await new Promise(resolve => setTimeout(resolve, 5000));
    }
  }
}

async function seed() {
  try {
    dotenv.config();

    if (!process.env.MONGODB_URI || !process.env.MONGODB_DB) {
      throw new Error('MONGODB_URI or MONGODB_DB is missing from .env');
    }

    await connectWithRetry();

    console.log('[seed] Clearing existing products and collections...');

    await Product.deleteMany({});
    await Collection.deleteMany({});

    console.log('[seed] Inserting collections...');

    const seededCollections = await Collection.insertMany(collections);

    const colMap: Record<string, string> = {};

    seededCollections.forEach(c => {
      colMap[c.title] = c._id.toString();
    });

    console.log('[seed] Inserting products...');

    const productDocs = products.map(p => ({
      name: p.name,
      category: p.category,
      collection: colMap[p.collection] ?? p.collection,
      price: p.price,
      compareAt: p.compareAt,
      description: p.description,
      images: [p.image],
      colours: p.colours,
      sizes: p.sizes,
      fabric: p.fabric,
      variants: p.variants,
      stock: p.stock,
      inStock: p.inStock,
      tags: p.tags,
      bestSeller: p.bestSeller,
      sku: p.sku,
      status: p.status,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));

    await Product.insertMany(productDocs);

    console.log('--------------------------------');
    console.log('[seed] SUCCESS!');
    console.log(`[seed] Collections: ${seededCollections.length}`);
    console.log(`[seed] Products: ${productDocs.length}`);
    console.log('--------------------------------');

  } catch (error: any) {
    console.error('[seed] FAILED:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log('[db] Database connection closed.');
  }
}

seed();


seed().catch(err => { console.error(err); process.exit(1) })
