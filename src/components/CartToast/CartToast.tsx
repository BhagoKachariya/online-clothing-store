import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ShoppingBag, X } from 'lucide-react'
import { useCart } from '../../context/CartContext'

export default function CartToast() {
  const { count } = useCart()
  const prev = useRef<number | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [countAtAdd, setCountAtAdd] = useState(0)

  const dismiss = () => {
    if (timer.current) clearTimeout(timer.current)
    setOpen(false)
  }

  useEffect(() => {
    if (prev.current !== null && count > prev.current) {
      setCountAtAdd(count)
      setOpen(true)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setOpen(false), 4000)
    }
    prev.current = count
  }, [count])

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])

  useEffect(() => {
    if (panel.current) (panel.current as HTMLElement & { inert: boolean }).inert = !open
  }, [open])

  const announcement = open && countAtAdd > 0 ? `Added to cart. ${countAtAdd} item${countAtAdd === 1 ? '' : 's'} in your cart.` : ''

  return (
    <>
      <div
        ref={panel}
        aria-hidden={!open}
        className={`fixed bottom-4 right-4 z-[60] flex w-[min(320px,calc(100vw-2rem))] items-center gap-3 rounded-xl bg-ink px-4 py-3 text-white shadow-xl transition-all duration-200 ease-out motion-reduce:transition-none sm:bottom-6 sm:right-6 ${open ? 'translate-y-0 scale-100 opacity-100' : 'pointer-events-none translate-y-3 scale-95 opacity-0'}`}
      >
        {countAtAdd > 0 && (
          <>
            <div className="rounded-full bg-cream/10 p-2"><ShoppingBag size={18} className="text-white" aria-hidden="true" /></div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">Added to cart</p>
              <p className="text-xs text-white/80">{countAtAdd} item{countAtAdd === 1 ? '' : 's'} in your cart</p>
            </div>
            <Link
              to="/cart"
              onClick={dismiss}
              tabIndex={open ? 0 : -1}
              className="ml-auto inline-flex shrink-0 items-center justify-center rounded-md bg-cream px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-cream/85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none"
            >
              View cart
            </Link>
            <button
              type="button"
              onClick={dismiss}
              tabIndex={open ? 0 : -1}
              aria-label="Dismiss cart notification"
              className="shrink-0 rounded-full p-2 text-white/70 transition hover:bg-cream/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </>
        )}
      </div>
      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{announcement}</p>
    </>
  )
}

