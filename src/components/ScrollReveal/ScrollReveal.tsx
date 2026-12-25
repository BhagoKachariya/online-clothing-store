import { ReactNode, useEffect, useRef, useState } from 'react'

interface Props {
  children: ReactNode
  className?: string
  delay?: number
  y?: number
  clip?: boolean
}

export default function ScrollReveal({ children, className = '', delay = 0, y = 16, clip = false }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.unobserve(el)
        }
      },
      { threshold: 0.05, rootMargin: '0px 0px -24px 0px' },
    )
    observer.observe(el)
    const fallback = window.setTimeout(() => setVisible(true), 1500)
    return () => {
      observer.disconnect()
      window.clearTimeout(fallback)
    }
  }, [])

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: visible ? `${delay}ms` : '0ms',
        transform: visible || clip ? 'none' : `translateY(${y}px)`,
        clipPath: clip ? (visible ? 'inset(0 0 0 0)' : 'inset(0 100% 0 0)') : undefined,
      }}
      className={`scroll-reveal ${visible ? 'opacity-100' : 'opacity-0'} ${className}`}
    >
      {children}
    </div>
  )
}
