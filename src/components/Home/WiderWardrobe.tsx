import { useText } from '../../hooks/useContent'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import ProductCard from '../ProductCard/ProductCard'
import ScrollReveal from '../ScrollReveal/ScrollReveal'
import { Product } from '../../types'

const pad = (n: number) => String(n).padStart(2, '0')

export default function WiderWardrobe({ products }: { products: Product[] }) {
  const t = useText()
  const railRef = useRef<HTMLDivElement>(null)
  const [atStart, setAtStart] = useState(true)
  const [atEnd, setAtEnd] = useState(true)
  const [progress, setProgress] = useState(0)
  const [range, setRange] = useState({ start: 0, end: Math.min(3, Math.max(0, products.length - 1)) })

  const update = useCallback(() => {
    const el = railRef.current
    if (!el) return
    const max = el.scrollWidth - el.clientWidth
    const x = Math.min(Math.max(el.scrollLeft, 0), Math.max(max, 0))
    setAtStart(x <= 2)
    setAtEnd(max <= 0 || x >= max - 2)
    setProgress(max > 0 ? (x / max) * 100 : 100)

    const items = Array.from(el.children) as HTMLElement[]
    if (!items.length) return
    const styles = window.getComputedStyle(el)
    const padL = parseFloat(styles.paddingLeft) || 0
    const padR = parseFloat(styles.paddingRight) || 0
    const viewStart = x + padL - 1
    const viewEnd = x + el.clientWidth - padR + 1
    let first = -1
    let last = -1
    items.forEach((child, i) => {
      const left = child.offsetLeft
      const right = left + child.offsetWidth
      if (right > viewStart && left < viewEnd) {
        if (first === -1) first = i
        last = i
      }
    })
    if (first === -1) { first = 0; last = 0 }
    setRange((prev) => (prev.start === first && prev.end === last ? prev : { start: first, end: last }))
  }, [])

  useEffect(() => {
    update()
    const el = railRef.current
    if (!el) return
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update)
      return () => window.removeEventListener('resize', update)
    }
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [update, products.length])

  const scrollByDir = (dir: 1 | -1) => {
    const el = railRef.current
    if (!el) return
    const first = el.firstElementChild as HTMLElement | null
    const gap = parseFloat(window.getComputedStyle(el).columnGap || '0') || 0
    const step = (first?.getBoundingClientRect().width ?? el.clientWidth * 0.8) + gap
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollBy({ left: dir * step, behavior: reduce ? 'auto' : 'smooth' })
  }

  return (
    <section className="border-y border-ink/10 bg-cream-50 py-16 md:py-20" aria-labelledby="wardrobe-heading">
      <div className="container-page">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <ScrollReveal className="max-w-xl">
            <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-ink/45">
              <span aria-hidden="true" className="h-px w-8 bg-[#a8802f]" />
              {t('WiderWardrobe.1')}
            </p>
            <h2 id="wardrobe-heading" className="mt-4 font-serif text-4xl leading-[1.05] tracking-tight md:text-5xl">
              {t('WiderWardrobe.2')}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink/60">
              {t('WiderWardrobe.3')}
            </p>
          </ScrollReveal>

          <ScrollReveal delay={100} className="flex items-center gap-4">
            <p aria-hidden="true" className="whitespace-nowrap font-serif text-lg tabular-nums text-ink/40">
              {range.start === range.end ? (
                <span className="text-ink">{pad(range.start + 1)}</span>
              ) : (
                <>
                  <span className="text-ink">{pad(range.start + 1)}</span>
                  <span className="mx-1">â€“</span>
                  <span className="text-ink">{pad(range.end + 1)}</span>
                </>
              )}
              <span className="mx-1.5">/</span>
              {pad(products.length)}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => scrollByDir(-1)}
                disabled={atStart}
                aria-label="Previous products"
                className="inline-flex h-11 w-11 items-center justify-center border border-ink/25 text-ink transition-colors duration-200 hover:border-ink hover:bg-ink hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:pointer-events-none disabled:opacity-30 motion-reduce:transition-none"
              >
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollByDir(1)}
                disabled={atEnd}
                aria-label="Next products"
                className="inline-flex h-11 w-11 items-center justify-center border border-ink/25 text-ink transition-colors duration-200 hover:border-ink hover:bg-ink hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:pointer-events-none disabled:opacity-30 motion-reduce:transition-none"
              >
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>
          </ScrollReveal>
        </div>

        <ScrollReveal delay={140} y={20}>
          <div
            ref={railRef}
            onScroll={update}
            tabIndex={0}
            role="region"
            aria-label="The wider wardrobe products. Scroll horizontally or use the previous and next buttons."
            className="relative -mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 scroll-pl-5 outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink md:-mx-10 md:gap-6 md:px-10 md:scroll-pl-10"
          >
            {products.map((p) => (
              <div key={p.id} className="w-[76%] shrink-0 snap-start sm:w-[46%] md:w-[31%] lg:w-[23.5%]">
                <ProductCard product={p} />
              </div>
            ))}
          </div>
          <div aria-hidden="true" className="mt-5 flex items-center gap-4">
            <div className="h-px flex-1 bg-ink/10">
              <div
                className="h-px bg-ink transition-[width] duration-300 ease-out motion-reduce:transition-none"
                style={{ width: `${Math.max(6, progress)}%` }}
              />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-ink/40">{t('WiderWardrobe.4')}</span>
          </div>
        </ScrollReveal>
      </div>
    </section>
  )
}

