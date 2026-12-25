import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, X } from 'lucide-react'
import { Product } from '../../types'
import { money } from '../../lib/format'
import { useCart } from '../../context/CartContext'
import { useWishlist } from '../../context/WishlistContext'
import { useFlash } from '../../hooks/useAddFeedback'
import Visual from '../Visual'

const chip = (on: boolean) => `border rounded-full px-3 py-1 text-xs transition-colors motion-reduce:transition-none ${on ? 'border-ink bg-ink text-white' : 'border-ink/40 hover:border-ink hover:bg-ink/5'}`

export default function ProductCard({ product: p, showWishlist = true }: { product: Product; showWishlist?: boolean }) {
  const { add } = useCart()
  const { has, toggle } = useWishlist()
  const [added, flash] = useFlash()
  const [picking, setPicking] = useState(false)
  const [pickedSize, setPickedSize] = useState('')
  const [pickedColour, setPickedColour] = useState(p.colours[0] ?? '')
  const [addedLabel, setAddedLabel] = useState('')
  const [primaryPhoto, setPrimaryPhoto] = useState<'loading' | 'loaded' | 'error'>('loading')
  const [hoverPhoto, setHoverPhoto] = useState<'loading' | 'loaded' | 'error'>('loading')
  const [heartPop, setHeartPop] = useState(false)
  const toggleHeart = () => { toggle(p.id); setHeartPop(true); setTimeout(() => setHeartPop(false), 300) }
  const onSale = p.compareAt > p.price
  const useSvgDetail = primaryPhoto === 'error' && hoverPhoto === 'error' && Boolean(p.images[2])
  const showHoverLayer = hoverPhoto === 'loaded' || useSvgDetail
  const secondaryId = useSvgDetail ? p.images[2] : p.images[1]
  const colour = pickedColour || p.colours[0]

  const addWith = (size: string, colourName = colour) => {
    add(p, 1, colourName, size)
    setAddedLabel(`Added âœ“ Â· ${size}${p.colours.length > 1 ? ` Â· ${colourName}` : ''}`)
    setPicking(false)
    flash()
  }

  const handleQuickAdd = () => {
    if (p.sizes.length === 1) { addWith(p.sizes[0]); return }
    setPickedSize('')
    setPickedColour(p.colours[0] ?? '')
    setPicking((o) => !o)
  }

  return (
    <article className="group flex h-full flex-col">
      <div className="relative overflow-hidden">
        <Link to={`/products/${p.id}`} aria-label={p.name} className="group/img relative block aspect-[4/5] w-full overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
          <Visual
            id={p.images[0]}
            onPhotoStatus={setPrimaryPhoto}
            className={`h-full w-full transition-transform duration-500 ease-out motion-reduce:transition-none ${showHoverLayer ? 'group-hover:scale-[1.04] group-hover/img:scale-[1.04] group-focus-visible/img:scale-[1.04]' : 'origin-[50%_28%] group-hover:scale-[1.04] group-hover/img:scale-[1.04] group-focus-visible/img:scale-[1.04]'}`}
          />
          {secondaryId && (
            <Visual
              key={secondaryId}
              id={secondaryId}
              onPhotoStatus={useSvgDetail ? undefined : setHoverPhoto}
              className={`pointer-events-none absolute inset-0 h-full w-full transition-all duration-500 ease-out motion-reduce:transition-none ${showHoverLayer ? 'opacity-0 group-hover:scale-[1.04] group-hover:opacity-100 group-focus-visible/img:scale-[1.04] group-focus-visible/img:opacity-100' : 'opacity-0'}`}
            />
          )}
        </Link>
        {(onSale || !p.inStock) && (
          <span className={`absolute left-2 top-2 z-10 px-3 py-1 text-xs text-white ${p.inStock ? 'bg-sale' : 'bg-ink'}`}>{p.inStock ? 'Sale' : 'Sold out'}</span>
        )}
        {p.bestSeller && p.inStock && !onSale && <span className="absolute left-2 top-2 z-10 bg-ink px-3 py-1 text-xs text-white">Best seller</span>}
        {showWishlist && (
          <button
            type="button"
            aria-label={has(p.id) ? `Remove ${p.name} from wishlist` : `Add ${p.name} to wishlist`}
            aria-pressed={has(p.id)}
            onClick={toggleHeart}
            className="absolute right-2 top-2 z-10 rounded-full bg-cream/90 p-2 transition hover:bg-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none"
          >
            <Heart size={18} fill={has(p.id) ? '#c8102e' : 'none'} color={has(p.id) ? '#c8102e' : '#121212'} className={`transition-transform duration-200 motion-reduce:transition-none ${heartPop ? 'scale-125' : 'scale-100'}`} />
          </button>
        )}
      </div>
      <div className="flex flex-1 flex-col pt-3 text-center">
        <Link to={`/products/${p.id}`} className="block text-sm hover:underline md:text-base">{p.name}</Link>
        <p className="mt-auto pt-1 text-sm">
          {onSale && <s className="mr-2 text-ink/50">{money(p.compareAt)}</s>}
          <span className={`text-2xl font-bold ${onSale ? 'text-sale' : ''}`}>{money(p.price)}</span>
        </p>
        {picking && p.inStock ? (
          <div className="mt-3 rounded-lg border border-ink/15 bg-cream-50 p-3 text-left">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-medium text-ink/70">Choose a size</p>
              <button type="button" onClick={() => setPicking(false)} aria-label="Close size picker" className="-m-1 rounded p-1 text-ink/50 hover:text-ink focus-visible:outline focus-visible:outline-2">
                <X size={14} />
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {p.sizes.map((s) => (
                <button key={s} type="button" aria-pressed={pickedSize === s} className={chip(pickedSize === s)} onClick={() => { setPickedSize(s); if (p.colours.length <= 1) addWith(s, colour) }}>
                  {s}
                </button>
              ))}
            </div>
            {p.colours.length > 1 && (
              <>
                <p className="mt-3 text-xs font-medium text-ink/70">Colour</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {p.colours.map((c) => (
                    <button key={c} type="button" aria-pressed={pickedColour === c} className={chip(pickedColour === c)} onClick={() => setPickedColour(c)}>{c}</button>
                  ))}
                </div>
                <button type="button" disabled={!pickedSize} onClick={() => pickedSize && addWith(pickedSize, colour)} className="btn mt-3 w-full !py-2 text-xs disabled:opacity-40">
                  {pickedSize ? `Add size ${pickedSize}` : 'Select a size'}
                </button>
              </>
            )}
          </div>
        ) : (
          <button type="button" disabled={!p.inStock} onClick={handleQuickAdd} aria-expanded={picking ? true : undefined} className="btn-outline mt-3 w-full !py-2.5 disabled:opacity-40">
            {!p.inStock ? 'Sold out' : added ? addedLabel : 'Quick add'}
          </button>
        )}
      </div>
    </article>
  )
}

