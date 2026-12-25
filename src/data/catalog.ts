import type { Collection, Product, ProductStatus, StoreContent } from '../types'

interface CatalogEntry {
  id: string
  name: string
  category: string
  collection: string
  price: number
  compareAt: number
  description: string
  image: string
  colour: string
  fabric: string
  bestSeller?: boolean
  tags: string[]
  stock?: number[]
  status?: ProductStatus
}

const SIZES = ['XS', 'S', 'M', 'L', 'XL']
const DEFAULT_STOCK = [8, 12, 15, 11, 7]

const entries: CatalogEntry[] = [
  {
    id: 'p1', name: 'Powder Blue Linen Shirt', category: 'Shirts', collection: 'tops',
    price: 1899, compareAt: 2399,
    description: 'A relaxed button-down shirt in breathable powder-blue linen with a band collar, roll-up sleeves and a curved hem.',
    image: '/images/p1-1.jpg', colour: 'Powder Blue', fabric: '100% European flax linen',
    tags: ['linen', 'shirt', 'everyday'],
  },
  {
    id: 'p2', name: 'Oat Linen Shirt Dress', category: 'Dresses', collection: 'dresses',
    price: 2899, compareAt: 3499,
    description: 'An easy midi shirt dress in warm oat linen with chest pockets, a self-tie waist and side slits.',
    image: '/images/p2-1.jpg', colour: 'Oatmeal', fabric: '100% linen',
    bestSeller: true, tags: ['linen', 'dress', 'midi'],
  },
  {
    id: 'p3', name: 'Sage Linen Shirt', category: 'Shirts', collection: 'tops',
    price: 1999, compareAt: 2499,
    description: 'A soft sage linen shirt with a classic collar and relaxed fit, made for warm days and effortless layering.',
    image: '/images/p3-1.jpg', colour: 'Sage Green', fabric: '100% linen',
    stock: [10, 14, 12, 9, 5], tags: ['linen', 'shirt', 'workwear'],
  },
  {
    id: 'p4', name: 'Sage Linen Waistcoat Set', category: 'Co-ord Sets', collection: 'tops',
    price: 4299, compareAt: 4999,
    description: 'A tailored sage waistcoat with a button front and matching wide-leg trousers for an effortlessly polished co-ord.',
    image: '/images/p4-1.jpg', colour: 'Sage Green', fabric: 'Linen blend',
    stock: [6, 9, 10, 7, 4], tags: ['linen', 'co-ord', 'waistcoat'],
  },
  {
    id: 'p5', name: 'Blush Linen Co-ord Set', category: 'Co-ord Sets', collection: 'tops',
    price: 4499, compareAt: 5299,
    description: 'A blush-pink linen shirt and wide-leg trouser set with a relaxed drape and tonal buttons.',
    image: '/images/p5-1.jpg', colour: 'Blush Pink', fabric: '100% linen',
    stock: [7, 11, 12, 8, 5], tags: ['linen', 'co-ord', 'pastel'],
  },
  {
    id: 'p6', name: 'Rust Ribbed Knit Sweater', category: 'Knitwear', collection: 'tops',
    price: 2499, compareAt: 2999,
    description: 'A chunky rib-knit crewneck sweater in warm rust, softly structured for cooler days.',
    image: '/images/p6-1.jpg', colour: 'Rust Brown', fabric: 'Cotton-wool blend',
    bestSeller: true, tags: ['knitwear', 'sweater', 'winter'],
  },
  {
    id: 'p7', name: 'Olive Utility Jacket', category: 'Jackets', collection: 'jackets',
    price: 3299, compareAt: 3899,
    description: 'An olive utility jacket with flap chest pockets, a button front and a relaxed shirt-jacket fit.',
    image: '/images/p7-1.jpg', colour: 'Olive Green', fabric: 'Cotton twill',
    stock: [9, 13, 14, 10, 6], tags: ['jacket', 'utility', 'layering'],
  },
  {
    id: 'p8', name: 'Charcoal Tailored Blazer', category: 'Blazers', collection: 'jackets',
    price: 4999, compareAt: 5999,
    description: 'A sharp charcoal-grey blazer with notch lapels, a single button and a tailored straight fit.',
    image: '/images/p8-1.jpg', colour: 'Charcoal', fabric: 'Wool blend',
    stock: [5, 8, 9, 6, 3], tags: ['blazer', 'tailored', 'workwear'],
  },
  {
    id: 'p9', name: 'Terracotta Linen Blazer', category: 'Blazers', collection: 'jackets',
    price: 4299, compareAt: 4999,
    description: 'A relaxed terracotta blazer with notch lapels and patch pockets, cut for warm-weather tailoring.',
    image: '/images/p9-1.jpg', colour: 'Terracotta', fabric: 'Linen blend',
    tags: ['blazer', 'linen', 'tailored'],
  },
  {
    id: 'p10', name: 'Cream Ribbed Knit Sweater', category: 'Knitwear', collection: 'tops',
    price: 2299, compareAt: 2799,
    description: 'A cosy cream ribbed crewneck sweater with dropped shoulders and a slouchy fit.',
    image: '/images/p10-1.jpg', colour: 'Ivory', fabric: 'Cotton-wool blend',
    bestSeller: true, tags: ['knitwear', 'sweater', 'neutral'],
  },
  {
    id: 'p11', name: 'Cream Longline Cardigan', category: 'Cardigans', collection: 'jackets',
    price: 3199, compareAt: 3799,
    description: 'An open-front cream cardigan with a textured rib knit, deep patch pockets and an easy longline shape.',
    image: '/images/p11-1.jpg', colour: 'Cream', fabric: 'Cotton knit',
    stock: [7, 10, 12, 8, 5], tags: ['cardigan', 'knitwear', 'layering'],
  },
  {
    id: 'p12', name: 'White Linen Wrap Top', category: 'Tops', collection: 'tops',
    price: 1999, compareAt: 2399,
    description: 'A crisp white linen wrap top with a V-neck and three-quarter sleeves, finished with a side tie.',
    image: '/images/p12-1.jpg', colour: 'White', fabric: '100% linen',
    tags: ['linen', 'top', 'summer'],
  },
  {
    id: 'p13', name: 'Rust Ribbed Knit Midi Dress', category: 'Dresses', collection: 'dresses',
    price: 2999, compareAt: 3599,
    description: 'A body-skimming rust rib-knit midi dress with three-quarter sleeves and a belted waist.',
    image: '/images/p13-1.jpg', colour: 'Rust', fabric: 'Ribbed viscose knit',
    bestSeller: true, tags: ['dress', 'knitwear', 'midi'],
  },
  {
    id: 'p14', name: 'Mustard Linen Wrap Midi Dress', category: 'Dresses', collection: 'dresses',
    price: 2799, compareAt: 3299,
    description: 'A mustard-yellow linen wrap dress with puff sleeves, a self-tie waist and a softly ruffled hem.',
    image: '/images/Dresses.jpg', colour: 'Mustard Yellow', fabric: '100% linen',
    bestSeller: true, tags: ['linen', 'dress', 'wrap'],
  },
  {
    id: 'p15', name: 'Lilac Pleated Yoke Top', category: 'Tops', collection: 'tops',
    price: 1799, compareAt: 2199,
    description: 'A lilac cotton top with pintuck pleats, a ruffled yoke and softly voluminous sleeves.',
    image: '/images/Tops.jpg', colour: 'Lilac', fabric: 'Cotton',
    tags: ['top', 'cotton', 'pastel'],
  },
  {
    id: 'p16', name: 'Powder Blue Floral Kurta', category: 'Kurtas', collection: 'kurtas',
    price: 1699, compareAt: 1999,
    description: 'A powder-blue block-print kurta with a notched neckline, three-quarter sleeves and delicate lace trim.',
    image: '/images/kurttas.jpg', colour: 'Powder Blue', fabric: 'Cotton',
    bestSeller: true, stock: [3, 6, 8, 5, 2], tags: ['kurta', 'block-print', 'cotton'],
  },
  {
    id: 'p17', name: 'Camel Cropped Jacket', category: 'Jackets', collection: 'jackets',
    price: 3899, compareAt: 4499,
    description: 'A camel cropped jacket with a classic collar, button front and flap pockets for polished layering.',
    image: '/images/Jackets.jpg', colour: 'Camel', fabric: 'Wool blend',
    tags: ['jacket', 'cropped', 'layering'],
  },
]

const pad = (n: number) => String(n).padStart(3, '0')

export function createCatalog(): { products: Product[]; collections: Collection[]; content: StoreContent } {
  const now = Date.now()
  const products: Product[] = entries.map((e, i) => {
    const stockBySize = e.stock ?? DEFAULT_STOCK
    const variants = SIZES.map((size, idx) => ({
      id: `v${idx + 1}-${size.toLowerCase()}`,
      colour: e.colour,
      size,
      stock: stockBySize[idx] ?? 0,
    }))
    const stock = variants.reduce((sum, v) => sum + v.stock, 0)
    const createdAt = new Date(now - i * 86400000).toISOString()
    return {
      id: e.id,
      name: e.name,
      category: e.category,
      collection: e.collection,
      price: e.price,
      compareAt: e.compareAt,
      description: e.description,
      images: [e.image],
      colours: [e.colour],
      sizes: [...SIZES],
      fabric: e.fabric,
      inStock: stock > 0,
      stock,
      bestSeller: e.bestSeller ?? false,
      sku: `AUR-${pad(i + 1)}`,
      status: e.status ?? 'active',
      tags: e.tags,
      variants,
      createdAt,
      updatedAt: createdAt,
    }
  })

  const collections: Collection[] = [
    { id: 'dresses', title: 'Dresses', description: 'Linen shirt dresses, knit midis and easy wrap silhouettes.', image: '/images/Dresses.jpg', order: 0, visible: true },
    { id: 'tops', title: 'Tops', description: 'Shirts, blouses, knitwear and co-ords in soft, breathable fabrics.', image: '/images/Tops.jpg', order: 1, visible: true },
    { id: 'kurtas', title: 'Kurtas', description: 'Everyday block prints and relaxed silhouettes in pure cotton.', image: '/images/kurttas.jpg', order: 2, visible: true },
    { id: 'jackets', title: 'Jackets', description: 'Blazers, utility jackets and cardigans for effortless layering.', image: '/images/Jackets.jpg', order: 3, visible: true },
  ]

  const content: StoreContent = {
    announcement: 'Free shipping on orders above ₹1,999 · Easy 15-day returns',
    heroSlides: [
      {
        id: 'slide-1', heading: 'The New Collection',
        text: 'Breathable linen, soft knits and relaxed tailoring for everyday dressing.',
        cta: 'Shop new arrivals', to: '/collections',
        image: '/images/clothing-banners/hero-1-new-collection.jpg',
      },
      {
        id: 'slide-2', heading: 'Everyday Essentials',
        text: 'Elevated basics in warm, earthy tones — made for layering all year round.',
        cta: 'Explore the edit', to: '/collections/tops',
        image: '/images/clothing-banners/hero-2-mega-sale.jpg',
      },
    ],
    testimonials: [],
  }

  return { products, collections, content }
}
