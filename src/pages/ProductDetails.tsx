import { FormEvent, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronDown, Heart, Minus, Plus, X, Info, Star } from 'lucide-react'
import { money } from '../lib/format'
import { formatDate } from '../lib/format'
import { db } from '../lib/db'
import { useTable } from '../hooks/useTable'
import { usePolicies, useSite } from '../hooks/useHome'
import { fillTemplate, policyVars, swatchColor } from '../lib/storefront'
import { useCart } from '../context/CartContext'
import { useWishlist } from '../context/WishlistContext'
import { useProducts } from '../context/ProductsAdminContext'
import { useToast } from '../components/Admin/ui'
import { useFlash } from '../hooks/useAddFeedback'
import ProductGrid from '../components/ProductGrid/ProductGrid'
import ImageMagnifier from '../components/ImageMagnifier/ImageMagnifier'
import Visual from '../components/Visual'
import SizeGuide from '../components/SizeGuide/SizeGuide'
import ScrollReveal from '../components/ScrollReveal/ScrollReveal'
import { Portal, useDialog } from '../components/Overlay/Overlay'

function Accordion({ title, children }: { title: string; children: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b border-ink/10">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between py-4 text-left text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {title}
        <ChevronDown size={18} className={`transition-transform duration-300 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} />
      </button>
      <div className={`grid transition-all duration-300 ease-out motion-reduce:transition-none ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
        <div className="overflow-hidden">
          <p className="pb-4 text-sm text-ink/75">{children}</p>
        </div>
      </div>
    </div>
  )
}

function ImageLightbox({ open, onClose, imageId, name }: { open: boolean; onClose: () => void; imageId: string; name: string }) {
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  useDialog(open, onClose, panelRef, closeRef)

  return (
    <Portal>
      <div
        className={`fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm transition-opacity duration-200 motion-reduce:transition-none ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={`${name} enlarged image`}
        aria-hidden={!open}
        tabIndex={-1}
        onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
        className={`fixed inset-0 z-[95] flex items-center justify-center p-4 transition-all duration-200 ease-out motion-reduce:transition-none ${open ? 'visible scale-100 opacity-100' : 'invisible pointer-events-none scale-95 opacity-0'}`}
      >
        <div className="relative w-full max-w-2xl">
          <Visual id={imageId} className="aspect-square w-full rounded" iconSize={200} />
          <button
            ref={closeRef}
            type="button"
            className="absolute right-2 top-2 rounded-full bg-cream/90 p-2 shadow transition hover:bg-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none"
            aria-label="Close image preview"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>
      </div>
    </Portal>
  )
}

const swatch = (on: boolean) => `rounded-full border-2 transition-transform duration-200 motion-reduce:transition-none ${on ? 'scale-110 border-ink' : 'border-ink/40 hover:border-ink'}`

export default function ProductDetails() {
  const { id } = useParams()
  const products = useProducts()
  const p = products.find((x) => x.id === id)
  const { add } = useCart()
  const { has, toggle } = useWishlist()
  const navigate = useNavigate()
  const [img, setImg] = useState(0)
  const [pickedColour, setColour] = useState('')
  const colour = pickedColour || p?.colours[0] || ''
  const [size, setSize] = useState(p?.sizes[2] ?? '')
  const [qty, setQty] = useState(1)
  const [added, flash] = useFlash()
  const [heartPop, setHeartPop] = useState(false)
  const [lightbox, setLightbox] = useState(false)
  const [showSizeGuide, setShowSizeGuide] = useState(false)
  const reviews = useTable('reviews')
  const settings = useTable('settings')
  const policies = usePolicies()
  const site = useSite()
  const { toast } = useToast()
  const [rev, setRev] = useState({ name: '', rating: 5, title: '', body: '' })
  const [revError, setRevError] = useState('')

  if (!p) return <div className="container-page py-24 text-center"><h1 className="text-3xl">Product not found</h1><Link to="/collections" className="btn mt-6">Browse collections</Link></div>
  const sale = p.compareAt > p.price
  const discountPct = sale ? Math.round((1 - p.price / p.compareAt) * 100) : 0
  const lowStock = p.inStock && p.stock > 0 && p.stock <= settings.lowStockThreshold
  const productPolicy = policies.product ?? {}
  const policyTokens = policyVars(settings, { category: p.category, fabric: p.fabric })
  const related = products.filter((x) => x.collection === p.collection && x.id !== p.id).concat(products.filter((x) => x.collection !== p.collection && x.id !== p.id)).slice(0, 4)

  const toggleHeart = () => { toggle(p.id); setHeartPop(true); setTimeout(() => setHeartPop(false), 300) }
  const approvedReviews = reviews.filter((r) => r.productId === p.id && r.status === 'approved')
  const avgRating = approvedReviews.length ? approvedReviews.reduce((s, r) => s + r.rating, 0) / approvedReviews.length : 0

  const submitReview = async (e: FormEvent) => {
    e.preventDefault()
    if (!rev.name.trim()) { setRevError('Please enter your name.'); return }
    if (rev.body.trim().length < 10) { setRevError('Write at least 10 characters.'); return }
    try {
    await db.reviews.create({
      productId: p.id, productName: p.name, customerName: rev.name.trim(), rating: rev.rating,
      title: rev.title.trim() || undefined, body: rev.body.trim(),
    })
    } catch (err) {
      setRevError(err instanceof Error ? err.message : 'Could not submit your review.')
      return
    }
    setRev({ name: '', rating: 5, title: '', body: '' })
    setRevError('')
    toast('Thanks! Your review has been submitted for moderation.')
  }

  return (
    <div key={p.id} className="container-page py-10">
      <nav className="mb-8 text-sm text-ink/60" aria-label="Breadcrumb">
        <Link to="/" className="hover:underline">Home</Link>
        <span className="mx-2">/</span>
        <Link to="/collections" className="hover:underline">Collections</Link>
        <span className="mx-2">/</span>
        <Link to={`/collections/${p.collection}`} className="hover:underline">{p.category}</Link>
        <span className="mx-2">/</span>
        <span className="text-ink" aria-current="page">{p.name}</span>
      </nav>
      <div className="grid gap-8 md:grid-cols-2 md:gap-14">
        <div>
          <button
            type="button"
            aria-label={`Zoom in on ${p.name} image`}
            className="group relative block w-full cursor-zoom-in overflow-hidden rounded text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            onClick={() => setLightbox(true)}
          >
            <ImageMagnifier className="aspect-square w-full">
              <Visual
                key={p.images[img]}
                id={p.images[img]}
                className={`aspect-square w-full animate-product-image motion-reduce:animate-none`}
                iconSize={120}
              />
            </ImageMagnifier>
            <span className="absolute bottom-3 left-3 rounded-full bg-ink/80 px-3 py-1 text-xs text-white">Click to zoom</span>
            <button
              type="button"
              aria-label={has(p.id) ? `Remove ${p.name} from wishlist` : `Add ${p.name} to wishlist`}
              aria-pressed={has(p.id)}
              onClick={(e) => { e.stopPropagation(); toggle(p.id) }}
              className="absolute bottom-3 right-3 rounded-full bg-cream/90 p-2 transition hover:bg-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <Heart size={20} fill={has(p.id) ? '#c8102e' : 'none'} color={has(p.id) ? '#c8102e' : '#121212'} />
            </button>
          </button>
          <div className="mt-3 grid grid-cols-4 gap-3">
            {p.images.map((im, i) => (
              <button
                key={im}
                type="button"
                aria-label={`Show image ${i + 1}`}
                aria-pressed={i === img}
                onClick={() => setImg(i)}
                className={`border-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${i === img ? 'border-ink' : 'border-transparent'}`}
              >
                <Visual id={im} className="aspect-square w-full" iconSize={28} />
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="text-sm text-ink/60">{p.category}</p>
          <h1 className="mt-1 text-4xl text-left">{p.name}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-3 text-xl">
            {sale && <s className="text-ink/50">{money(p.compareAt)}</s>}<span className={sale ? 'text-sale' : ''}>{money(p.price)}</span>
            {sale && <span className="bg-sale px-2 py-0.5 text-xs text-white">{discountPct}% off</span>}
          </p>
          <p className="mt-1 text-xs text-ink/60">Inclusive of taxes. {p.inStock ? (lowStock ? <span className="text-sale font-medium">Only {p.stock} left in stock</span> : `${p.stock} in stock`) : 'Out of stock'}</p>
          <p className="my-5 text-ink/80">{p.description}</p>

          <fieldset className="mb-4"><legend className="mb-2 text-sm">Colour: {colour}</legend>
            <div className="flex flex-wrap gap-2">{p.colours.map((c) => (
              <button key={c} type="button" aria-pressed={c === colour} aria-label={`Colour ${c}`} className={`${swatch(c === colour)} h-9 w-9 bg-cream shadow-sm`} style={{ background: swatchColor(site.swatches, c) }} onClick={() => setColour(c)} />
            ))}</div></fieldset>
          <fieldset className="mb-4"><legend className="mb-2 text-sm">Size: {size}</legend>
            <div className="flex flex-wrap gap-2">{p.sizes.map((s) => <button key={s} type="button" aria-pressed={s === size} className={`border px-4 py-2 text-sm transition-colors motion-reduce:transition-none ${s === size ? 'border-ink bg-ink text-white' : 'border-ink/40 hover:border-ink'}`} onClick={() => setSize(s)}>{s}</button>)}</div></fieldset>

          <div className="mb-5 flex items-center gap-3">
            <p className="text-sm">Quantity</p>
            <div className="inline-flex items-center border border-ink/40">
              <button type="button" className="p-3" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))}><Minus size={14} /></button>
              <span className="w-10 text-center">{qty}</span>
              <button type="button" className="p-3" aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(Math.min(p.stock || 1, 10), q + 1))}><Plus size={14} /></button>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <button type="button" className="btn-outline w-full" disabled={!p.inStock} onClick={() => { add(p, qty, colour, size); flash() }}>{!p.inStock ? 'Sold out' : added ? 'Added âœ“' : 'Add to cart'}</button>
            <button type="button" className="btn w-full" disabled={!p.inStock} onClick={() => { add(p, qty, colour, size); navigate('/cart') }}>Buy now</button>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" className="inline-flex items-center gap-2 text-sm underline" onClick={() => setShowSizeGuide(true)}><Info size={16} /> Size guide</button>
            <Link to="/contact#shipping-returns" className="inline-flex items-center gap-2 text-sm underline"><Info size={16} /> Shipping &amp; returns</Link>
          </div>

          <div className="mt-8 border-t border-ink/10">
            {productPolicy.care && <Accordion title={productPolicy.careTitle ?? ''}>{fillTemplate(productPolicy.care, policyTokens)}</Accordion>}
            {productPolicy.shipping && <Accordion title={productPolicy.shippingTitle ?? ''}>{fillTemplate(productPolicy.shipping, policyTokens)}</Accordion>}
            {productPolicy.returns && <Accordion title={productPolicy.returnsTitle ?? ''}>{fillTemplate(productPolicy.returns, policyTokens)}</Accordion>}
          </div>
        </div>
      </div>
      <section className="mt-16 border-t border-ink/10 pt-10">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl">Customer reviews</h2>
            {approvedReviews.length > 0 && (
              <p className="mt-1 flex items-center gap-2 text-sm text-ink/60">
                <span className="flex gap-0.5" aria-hidden="true">{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={14} fill={n <= Math.round(avgRating) ? '#a8802f' : 'none'} color="#a8802f" />)}</span>
                {avgRating.toFixed(1)} Â· {approvedReviews.length} review{approvedReviews.length === 1 ? '' : 's'}
              </p>
            )}
            {approvedReviews.length === 0 ? (
              <p className="mt-3 text-sm text-ink/60">No reviews yet. Be the first to review this product.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {approvedReviews.map((r) => (
                  <li key={r.id} className="rounded-lg border border-ink/10 p-4">
                    <div className="flex items-center gap-2">
                      <span className="flex gap-0.5" aria-label={`${r.rating} out of 5 stars`}>
                        {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={13} fill={n <= r.rating ? '#a8802f' : 'none'} color="#a8802f" />)}
                      </span>
                      <span className="text-xs text-ink/45">{formatDate(r.createdAt)}</span>
                    </div>
                    {r.title && <p className="mt-1.5 text-sm font-medium">{r.title}</p>}
                    <p className="mt-1 text-sm text-ink/75">{r.body}</p>
                    <p className="mt-2 text-xs text-ink/50">â€” {r.customerName}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <form onSubmit={submitReview} noValidate className="h-fit rounded-xl border border-ink/10 bg-cream p-5 sm:p-6">
            <h3 className="text-xl">Write a review</h3>
            <p className="mt-1 text-xs text-ink/50">Reviews appear on this page once approved by the store team.</p>
            <div className="mt-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="rev-name" className="mb-1 block text-sm">Your name</label>
                  <input id="rev-name" className="input" value={rev.name} onChange={(e) => { setRev({ ...rev, name: e.target.value }); setRevError('') }} />
                </div>
                <div>
                  <label htmlFor="rev-rating" className="mb-1 block text-sm">Rating</label>
                  <select id="rev-rating" className="input" value={rev.rating} onChange={(e) => setRev({ ...rev, rating: Number(e.target.value) })}>
                    {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n === 1 ? '' : 's'}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="rev-title" className="mb-1 block text-sm">Title <span className="text-ink/40">(optional)</span></label>
                <input id="rev-title" className="input" value={rev.title} onChange={(e) => setRev({ ...rev, title: e.target.value })} placeholder="Lovely fit and fabric" />
              </div>
              <div>
                <label htmlFor="rev-body" className="mb-1 block text-sm">Your review</label>
                <textarea id="rev-body" rows={4} className="input" value={rev.body} onChange={(e) => { setRev({ ...rev, body: e.target.value }); setRevError('') }} placeholder="What did you like about it?" />
              </div>
              {revError && <p className="text-xs text-sale" role="alert">{revError}</p>}
              <button type="submit" className="btn w-full">Submit review</button>
            </div>
          </form>
        </div>
      </section>

      <section className="mt-20"><h2 className="mb-8 text-center text-3xl">You may also like</h2><ProductGrid products={related} /></section>

      <SizeGuide open={showSizeGuide} onClose={() => setShowSizeGuide(false)} />
      <ImageLightbox open={lightbox} onClose={() => setLightbox(false)} imageId={p.images[img]} name={p.name} />
    </div>
  )
}

