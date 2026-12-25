import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import Visual from '../Visual'

interface Slide { id: string; heading: string; text: string; cta: string; to: string; dark?: boolean; image?: string }

type PlayMode = 'auto' | 'paused' | 'playing'

export default function HeroCarousel({ slides, height = 'min-h-[85vh]', interval = 6000 }: { slides: Slide[]; height?: string; interval?: number }) {
  const [index, setIndex] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [mode, setMode] = useState<PlayMode>('auto')
  const [inView, setInView] = useState(true)
  const [reduceMotion, setReduceMotion] = useState(false)
  const rootRef = useRef<HTMLElement>(null)
  const count = slides.length
  const current = count ? Math.min(index, count - 1) : 0
  const slide = slides[current]

  useEffect(() => {
    if (count && index >= count) setIndex(0)
  }, [count, index])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduceMotion(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    const el = rootRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.15 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const autoplay = count > 1 && mode !== 'paused' && inView && !reduceMotion && (mode === 'playing' || (!hovered && !focused))

  useEffect(() => {
    if (!autoplay) return
    const t = window.setInterval(() => setIndex((i) => (i + 1) % count), interval)
    return () => window.clearInterval(t)
  }, [autoplay, index, count, interval])

  if (!count || !slide) return null

  const go = (next: number) => {
    setIndex((next + count) % count)
    setMode('paused')
  }

  return (
    <section
      ref={rootRef}
      aria-roledescription="carousel"
      aria-label="Featured collections"
      className={`relative flex ${height} items-center justify-center overflow-hidden`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false) }}
    >
      {slides.map((s, i) => (
          <div
            key={s.id || i}
            aria-hidden="true"
            className={`absolute inset-0 transition-opacity duration-700 ease-out motion-reduce:transition-none ${i === current ? 'opacity-100' : 'opacity-0'}`}
          >
            {s.image ? (
              <img loading="lazy" src={s.image} alt="" key={i === current ? `hero-zoom-${current}` : `hero-img-${i}`} className={`absolute inset-0 h-full w-full object-cover ${i === current ? 'animate-hero-zoom' : ''}`} />
            ) : (
              <Visual key={i === current ? `hero-zoom-${current}` : `hero-visual-${i}`} id={s.id} className={`absolute inset-0 h-full w-full ${i === current ? 'animate-hero-zoom' : ''}`} iconSize={140} />
            )}
            <div className="absolute inset-0 bg-gradient-to-b from-cream/60 via-cream/40 to-transparent" />
          </div>
      ))}

      <div className="relative z-10 max-w-4xl px-6 text-center text-ink">
        <h1 key={`heading-${current}`} className="mx-auto max-w-3xl animate-hero-text text-4xl leading-tight drop-shadow-sm md:text-6xl">{slide.heading}</h1>
        <p key={`text-${current}`} className="mx-auto mt-4 max-w-xl animate-hero-text text-base text-ink/95 drop-shadow-sm [animation-delay:80ms] md:text-lg">{slide.text}</p>
        <Link
          key={`cta-${current}`}
          to={slide.to}
          className="mt-8 inline-flex animate-hero-text items-center justify-center bg-cream px-8 py-3 text-sm tracking-wide text-ink transition [animation-delay:140ms] hover:bg-ink hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none"
        >
          {slide.cta}
        </Link>
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous slide"
            onClick={() => go(current - 1)}
            className="absolute left-3 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-ink/15 text-ink backdrop-blur-sm transition hover:bg-ink/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none sm:flex md:left-6"
          >
            <ChevronLeft size={22} />
          </button>
          <button
            type="button"
            aria-label="Next slide"
            onClick={() => go(current + 1)}
            className="absolute right-3 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-ink/15 text-ink backdrop-blur-sm transition hover:bg-ink/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none sm:flex md:right-6"
          >
            <ChevronRight size={22} />
          </button>

          <div className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-0.5 rounded-full bg-ink/20 px-2 py-1.5 text-ink backdrop-blur-sm md:bottom-6">
            {slides.map((s, i) => (
              <button
                key={s.id || i}
                type="button"
                aria-label={`Show slide ${i + 1}: ${s.heading}`}
                aria-current={i === current ? 'true' : undefined}
                onClick={() => go(i)}
                className="flex h-7 w-7 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <span className={`block h-2 rounded-full transition-all duration-300 motion-reduce:transition-none ${i === current ? 'w-5 bg-cream' : 'w-2 bg-cream/50 hover:bg-cream/80'}`} />
              </button>
            ))}
            {!reduceMotion && (
              <>
                <span className="mx-1 h-4 w-px bg-cream/25" aria-hidden="true" />
                <button
                  type="button"
                  aria-label={mode === 'paused' ? 'Play slideshow' : 'Pause slideshow'}
                  onClick={() => setMode(mode === 'paused' ? 'playing' : 'paused')}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-ink/90 transition hover:bg-ink/5 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none"
                >
                  {mode === 'paused' ? <Play size={12} fill="currentColor" /> : <Pause size={12} fill="currentColor" />}
                </button>
              </>
            )}
          </div>
        </>
      )}
    </section>
  )
}

