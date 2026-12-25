import { FormEvent, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronDown, ChevronLeft, ChevronRight, Heart, Minus, Plus, RefreshCw, ShieldCheck, Truck, Info, Star, X } from 'lucide-react'
import { money, formatDate } from '../lib/format'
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
import type { Review } from '../types'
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
          <div className="pb-5 text-sm leading-6 text-ink/75">{children}</div>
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
  const approvedReviews = reviews.filter((r) => r.productId === p.id && r.status === 'approved')
  const avgRating = approvedReviews.length ? approvedReviews.reduce((s, r) => s + r.rating, 0) / approvedReviews.length : 0
  const ratingCounts = [5, 4, 3, 2, 1].map((n) => approvedReviews.filter((r) => r.rating === n).length)
  const selectedColour = colour || p.colours[0] || 'No colour'
  const selectedSize = size || p.sizes[0] || 'No size'

  const toggleHeart = () => { toggle(p.id); setHeartPop(true); setTimeout(() => setHeartPop(false), 300) }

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
    <div key={p.id} className="container-page py-10 md:py-14">
      <nav className="mb-8 text-sm text-ink/60" aria-label="Breadcrumb">
        <Link to="/" className="hover:underline">Home</Link>
        <span className="mx-2">/</span>
        <Link to="/collections" className="hover:underline">Collections</Link>
        <span className="mx-2">/</span>
        <Link to={`/collections/${p.collection}`} className="hover:underline">{p.category}</Link>
        <span className="mx-2">/</span>
        <span className="text-ink" aria-current="page">{p.name}</span>
      </nav>

      <div className="grid gap-10 md:grid-cols-2 md:gap-14 lg:gap-20">
        <div className="order-1 md:order-2">
          <div className="relative">
            <button
              type="button"
              aria-label={`Zoom in on ${p.name} image`}
              className="group relative block w-full cursor-zoom-in overflow-hidden rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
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
            </button>
            <div className="pointer-events-none absolute inset-0 flex items-center justify-between px-3">
              <button
                type="button"
                aria-label="Previous image"
                onClick={(e) => { e.stopPropagation(); setImg((i) => (i - 1 + p.images.length) % p.images.length) }}
                className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full bg-cream/90 text-ink shadow-sm transition hover:bg-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={(e) => { e.stopPropagation(); setImg((i) => (i + 1) % p.images.length) }}
                className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full bg-cream/90 text-ink shadow-sm transition hover:bg-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <ChevronRight size={18} />
              </button>
            </div>
            {(sale || !p.inStock || p.bestSeller) && (
              <div className="absolute left-3 top-3 flex flex-col gap-2">
                {sale && <span className="bg-sale px-3 py-1 text-xs font-semibold text-white">{discountPct}% off</span>}
                {!p.inStock && <span className="bg-ink px-3 py-1 text-xs font-semibold text-white">Sold out</span>}
                {p.bestSeller && p.inStock && !sale && <span className="bg-ink px-3 py-1 text-xs font-semibold text-white">Best seller</span>}
              </div>
            )}
            <span className="absolute bottom-3 left-3 rounded-full bg-ink/80 px-3 py-1 text-xs text-white">Click to zoom</span>
            <button
              type="button"
              aria-label={has(p.id) ? `Remove ${p.name} from wishlist` : `Add ${p.name} to wishlist`}
              aria-pressed={has(p.id)}
              onClick={(e) => { e.stopPropagation(); toggle(p.id) }}
              className="absolute bottom-3 right-3 rounded-full bg-cream/90 p-2.5 shadow-sm transition hover:bg-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <Heart size={20} fill={has(p.id) ? '#c8102e' : 'none'} color={has(p.id) ? '#c8102e' : '#121212'} />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-4 gap-3">
            {p.images.map((im, i) => (
              <button
                key={im}
                type="button"
                aria-label={`Show image ${i + 1}`}
                aria-pressed={i === img}
                onClick={() => setImg(i)}
                className={`overflow-hidden border-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${i === img ? 'border-ink' : 'border-ink/15 hover:border-ink/40'}`}
              >
                <Visual id={im} className="aspect-square w-full" iconSize={28} />
              </button>
            ))}
          </div>
        </div>

        <div className="order-2 md:order-1">
          <p className="text-sm uppercase tracking-[0.18em] text-ink/55">{p.category}</p>
          <h1 className="mt-2 text-left text-4xl font-normal md:text-5xl">{p.name}</h1>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <span className="flex gap-0.5" aria-label={`Rated ${avgRating.toFixed(1)} out of 5`}>
              {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={16} fill={n <= Math.round(avgRating) ? 'gold' : 'none'} color="gold" />)}
            </span>
            <span className="text-sm text-ink/60">
              {approvedReviews.length > 0 ? `${avgRating.toFixed(1)} · ${approvedReviews.length} review${approvedReviews.length === 1 ? '' : 's'}` : 'No reviews yet'}
            </span>
            {sale && <span className="bg-sale px-2 py-0.5 text-xs font-semibold text-white">{discountPct}% off</span>}
          </div>

          <div className="mt-4 flex flex-wrap items-end gap-3">
            {sale && <s className="text-lg text-ink/45">{money(p.compareAt)}</s>}
            <span className={`text-2xl font-bold md:text-3xl ${sale ? 'text-sale' : 'text-ink'}`}>{money(p.price)}</span>
            <span className="pb-1 text-sm text-ink/60">Inclusive of taxes</span>
          </div>

          <p className="mt-2 text-sm text-ink/70">
            {p.inStock ? (lowStock ? <span className="font-medium text-sale">Only {p.stock} left in stock</span> : <span>In stock · {p.stock} available</span>) : <span className="font-medium text-sale">Out of stock</span>}
          </p>

          <p className="mt-4 text-ink/80">{p.description}</p>

          <fieldset className="mt-6">
            <legend className="mb-2 flex items-center justify-between text-sm font-medium">
              <span>Colour: <span className="font-normal text-ink/60">{selectedColour}</span></span>
            </legend>
            <div className="flex flex-wrap gap-2.5">
              {p.colours.map((c) => (
                <button key={c} type="button" aria-pressed={c === colour} aria-label={`Colour ${c}`} className={`${swatch(c === colour)} h-10 w-10 bg-cream shadow-sm`} style={{ background: swatchColor(site.swatches, c) }} onClick={() => setColour(c)} />
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-5">
            <legend className="mb-2 flex items-center justify-between text-sm font-medium">
              <span>Size: <span className="font-normal text-ink/60">{selectedSize}</span></span>
              <button type="button" className="text-xs underline text-ink/60" onClick={() => setShowSizeGuide(true)}>Size guide</button>
            </legend>
            <div className="flex flex-wrap gap-2">
              {p.sizes.map((s) => (
                <button key={s} type="button" aria-pressed={s === size} className={`border px-4 py-2 text-sm transition-colors motion-reduce:transition-none ${s === size ? 'border-ink bg-ink text-white' : 'border-ink/40 hover:border-ink'}`} onClick={() => setSize(s)}>{s}</button>
              ))}
            </div>
          </fieldset>

          <div className="mt-4 flex items-center gap-4">
            <p className="text-sm font-medium">Quantity</p>
            <div className="inline-flex items-center border border-ink/40">
              <button type="button" className="px-3 py-2" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))}><Minus size={14} /></button>
              <span className="min-w-10 text-center">{qty}</span>
              <button type="button" className="px-3 py-2" aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(Math.min(p.stock || 1, 10), q + 1))}><Plus size={14} /></button>
            </div>
            <p className="text-xs text-ink/50">Max {Math.min(p.stock || 1, 10)}</p>
          </div>

          <div className="mt-6 flex flex-col gap-3">
            <button type="button" className="btn w-full py-4 text-base" disabled={!p.inStock} onClick={() => { add(p, qty, colour, size); flash() }}>{!p.inStock ? 'Sold out' : added ? 'Added ✓' : 'Add to cart'}</button>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" aria-pressed={has(p.id)} onClick={toggleHeart} className="btn-outline w-full gap-2 py-4 text-base">
                <Heart size={18} fill={has(p.id) ? '#c8102e' : 'none'} color={has(p.id) ? '#c8102e' : '#121212'} className={`transition-transform duration-200 motion-reduce:transition-none ${heartPop ? 'scale-125' : 'scale-100'}`} />
                Wishlist
              </button>
              <button type="button" className="btn w-full py-4 text-base" disabled={!p.inStock} onClick={() => { add(p, qty, colour, size); navigate('/cart') }}>Buy now</button>
            </div>
          </div>

          <div className="mt-6 grid gap-3 rounded-lg border border-ink/10 bg-cream-50 p-4 sm:grid-cols-3">
            <div className="flex items-center gap-2 text-sm text-ink/75"><Truck size={18} className="shrink-0" /> Free shipping over {money(settings.freeShippingThreshold)}</div>
            <div className="flex items-center gap-2 text-sm text-ink/75"><ShieldCheck size={18} className="shrink-0" /> Secure payments</div>
            <div className="flex items-center gap-2 text-sm text-ink/75"><RefreshCw size={18} className="shrink-0" /> Easy returns</div>
          </div>

          <div className="mt-6">
            <Accordion title="Product Information">{`${p.description} Fabric: ${p.fabric || 'See care label'}. Care: hand wash cold, avoid bleach, dry in shade.`}</Accordion>
            {productPolicy.care && <Accordion title={productPolicy.careTitle ?? 'Care'}>{fillTemplate(productPolicy.care, policyTokens)}</Accordion>}
            {productPolicy.shipping && <Accordion title={productPolicy.shippingTitle ?? 'Shipping'}>{fillTemplate(productPolicy.shipping, policyTokens)}</Accordion>}
            {productPolicy.returns && <Accordion title={productPolicy.returnsTitle ?? 'Returns'}>{fillTemplate(productPolicy.returns, policyTokens)}</Accordion>}
          </div>
        </div>
      </div>

      <section className="mt-16 border-t border-ink/10 pt-10">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <h2 className="text-2xl">Customer reviews</h2>
            <div className="mt-5 flex items-end gap-4">
              <p className="text-5xl font-medium leading-none">{approvedReviews.length ? avgRating.toFixed(1) : '—'}</p>
              <div>
                <div className="flex gap-0.5" aria-label={`Average rating ${avgRating.toFixed(1)} out of 5`}>
                  {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={18} fill={n <= Math.round(avgRating) ? 'gold' : 'none'} color="gold" />)}
                </div>
                <p className="mt-1 text-sm text-ink/60">{approvedReviews.length} review{approvedReviews.length === 1 ? '' : 's'}</p>
              </div>
            </div>

            {approvedReviews.length > 0 && (
              <div className="mt-6 space-y-2">
                {ratingCounts.map((count, i) => {
                  const rating = 5 - i
                  const width = approvedReviews.length ? (count / approvedReviews.length) * 100 : 0
                  return (
                    <div key={rating} className="flex items-center gap-3 text-sm">
                      <span className="w-8 text-right text-ink/60">{rating}</span>
                      <Star size={14} fill="gold" color="gold" aria-hidden="true" />
                      <div className="h-2 flex-1 overflow-hidden bg-ink/10">
                        <div className="h-full bg-ink" style={{ width: `${width}%` }} />
                      </div>
                      <span className="w-8 text-ink/50">{count}</span>
                    </div>
                  )
                })}
              </div>
            )}

            <div className="mt-6 max-h-96 space-y-3 overflow-y-auto pr-2">
              {approvedReviews.length === 0 ? (
                <p className="text-sm text-ink/60">No reviews yet. Be the first to review this product.</p>
              ) : (
                approvedReviews.map((r) => {
                  const reviewImage = (r as Review & { image?: string }).image
                  return (
                    <article key={r.id} className="rounded-lg border border-ink/10 p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-cream-200 text-sm font-semibold" aria-hidden="true">{r.customerName.charAt(0).toUpperCase()}</span>
                        <div className="flex-1">
                          <p className="text-sm font-medium">{r.customerName}</p>
                          <div className="flex items-center gap-2 text-xs text-ink/50">
                            <span className="flex gap-0.5" aria-label={`${r.rating} out of 5 stars`}>
                              {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={12} fill={n <= r.rating ? 'gold' : 'none'} color="gold" />)}
                            </span>
                            <span>{formatDate(r.createdAt)}</span>
                          </div>
                        </div>
                      </div>
                      {r.title && <p className="mt-2 text-sm font-medium">{r.title}</p>}
                      <p className="mt-1 text-sm text-ink/75">{r.body}</p>
                      {reviewImage && <img src={reviewImage} alt="" className="mt-2 aspect-video w-full rounded object-cover" loading="lazy" />}
                    </article>
                  )
                })
              )}
            </div>
          </div>

          <form onSubmit={submitReview} noValidate className="h-fit rounded-xl border border-ink/10 bg-cream p-5 sm:p-6">
            <h3 className="text-left text-xl">Write a review</h3>
            <p className="mt-1 text-xs text-ink/50">Reviews appear on this page once approved by the store team.</p>
            <div className="mt-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="rev-name" className="mb-1 block text-sm">Your name</label>
                  <input id="rev-name" className="input" value={rev.name} onChange={(e) => { setRev({ ...rev, name: e.target.value }); setRevError('') }} />
                </div>
                <div>
                  <label htmlFor="rev-title" className="mb-1 block text-sm">Title <span className="text-ink/40">(optional)</span></label>
                  <input id="rev-title" className="input" value={rev.title} onChange={(e) => setRev({ ...rev, title: e.target.value })} placeholder="Lovely fit and fabric" />
                </div>
              </div>
              <div>
                <span className="mb-2 block text-sm">Your rating</span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" aria-label={`${n} star${n === 1 ? '' : 's'}`} aria-pressed={rev.rating === n} onClick={() => setRev({ ...rev, rating: n })} className="p-1 text-ink/30 transition hover:scale-110 motion-reduce:transition-none">
                      <Star size={26} fill={n <= rev.rating ? 'gold' : 'none'} color={n <= rev.rating ? 'gold' : '#121212'} />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="rev-body" className="mb-1 block text-sm">Your review</label>
                <textarea id="rev-body" rows={4} className="input" value={rev.body} onChange={(e) => { setRev({ ...rev, body: e.target.value }); setRevError('') }} placeholder="What did you like about it?" />
              </div>
              {revError && <p className="text-xs text-sale" role="alert">{revError}</p>}
              <button type="submit" className="btn w-full py-3">Submit review</button>
            </div>
          </form>
        </div>
      </section>

      <section className="mt-20">
        <h2 className="mb-8 text-center text-3xl">You may also like</h2>
        <ProductGrid products={related} />
      </section>

      <SizeGuide open={showSizeGuide} onClose={() => setShowSizeGuide(false)} />
      <ImageLightbox open={lightbox} onClose={() => setLightbox(false)} imageId={p.images[img]} name={p.name} />
    </div>
  )
}
