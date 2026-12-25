import { useCallback, useEffect, useRef, useState } from 'react'

type ImageMagnifierProps = {
  children?: React.ReactNode
  className?: string
  lensSize?: number
  zoom?: number
}

export default function ImageMagnifier({ children, className = '', lensSize = 260, zoom = 2.5 }: ImageMagnifierProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const rafRef = useRef<number | null>(null)
  const [hasMouse, setHasMouse] = useState(false)
  const [imageSrc, setImageSrc] = useState('')
  const [visible, setVisible] = useState(false)
  const [target, setTarget] = useState({ x: 0, y: 0 })
  const [screen, setScreen] = useState({ x: 0, y: 0 })
  const [bgPos, setBgPos] = useState({ x: 0, y: 0 })

  useEffect(() => {
    const mql = window.matchMedia('(hover: hover) and (pointer: fine)')
    setHasMouse(mql.matches)
    const onChange = (e: MediaQueryListEvent) => setHasMouse(e.matches)
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const onLoad = (ev: Event) => {
      const img = ev.target as HTMLImageElement
      if (img.tagName === 'IMG' && img.complete && img.currentSrc) setImageSrc(img.currentSrc)
    }
    el.addEventListener('load', onLoad, { capture: true })
    return () => el.removeEventListener('load', onLoad, { capture: true })
  }, [])

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!hasMouse || !imageSrc) return
      const el = containerRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
        setVisible(false)
        return
      }
      setTarget({ x, y })
      setVisible(true)
    },
    [hasMouse, imageSrc]
  )

  const handleMouseLeave = useCallback(() => setVisible(false), [])

  useEffect(() => {
    if (!visible || !hasMouse || !imageSrc) return
    const update = () => {
      const el = containerRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const W = rect.width || 1
      const H = rect.height || 1
      const L = lensSize
      const screenX = Math.min(Math.max(0, target.x - L / 2), W - L)
      const screenY = Math.min(Math.max(0, target.y - L / 2), H - L)
      setScreen({ x: screenX, y: screenY })
      const fx = Math.min(1, Math.max(0, target.x / W))
      const fy = Math.min(1, Math.max(0, target.y / H))
      setBgPos({ x: L / 2 - fx * W * zoom, y: L / 2 - fy * H * zoom })
      rafRef.current = requestAnimationFrame(update)
    }
    update()
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current)
    }
  }, [visible, hasMouse, imageSrc, target, lensSize, zoom])

  const el = containerRef.current
  const rect = el ? el.getBoundingClientRect() : null
  const W = rect ? rect.width : 0
  const H = rect ? rect.height : 0

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden ${className}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onMouseEnter={() => {
        if (hasMouse && imageSrc) setVisible(true)
      }}
    >
      {children}
      {hasMouse && visible && imageSrc && W > 0 && H > 0 && (
        <div
          className="absolute pointer-events-none overflow-hidden border-2 border-white shadow-lg rounded-full transition-opacity duration-100"
          style={{
            width: lensSize,
            height: lensSize,
            left: screen.x,
            top: screen.y,
            backgroundImage: `url("${imageSrc}")`,
            backgroundSize: `${W * zoom}px ${H * zoom}px`,
            backgroundRepeat: 'no-repeat',
            backgroundPositionX: bgPos.x,
            backgroundPositionY: bgPos.y,
          }}
        />
      )}
    </div>
  )
}
