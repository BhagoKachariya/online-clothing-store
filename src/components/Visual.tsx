import { ReactNode, useId, useState } from 'react'
import { isDirectImageRef, useImageSrc } from '../lib/images'

type Kind = 'dress' | 'top' | 'kurta' | 'jacket' | 'pants' | 'gown'
const bg: Record<string, [string, string]> = { mustard: ['#fbf6e6', '#efdfae'], stone: ['#f6f5f3', '#dcd8d2'], indigo: ['#f1f4fa', '#cdd8ec'], blush: ['#fcf2f1', '#efd3d0'] }
const cloth: Record<string, [string, string, string]> = {
  mustard: ['#f4d46f', '#d19a1f', '#8a6410'], stone: ['#ece8e2', '#b9b3aa', '#7a746b'],
  indigo: ['#7f95c9', '#3f5a99', '#233663'], blush: ['#f8d3d0', '#e09a96', '#a9605c'],
}
const body: Record<Kind, string> = {
  top: 'M34 26L18 40L26 52L35 46V96H65V46L74 52L82 40L66 26Q50 36 34 26Z',
  dress: 'M37 24L33 56L22 102H78L67 56L63 24Q50 34 37 24Z',
  kurta: 'M35 24L17 43L25 54L33 48L31 104H69L67 48L75 54L83 43L65 24Q50 36 35 24Z',
  jacket: 'M34 24L15 42L21 84L30 80L31 100H69L70 80L79 84L85 42L66 24L56 30L50 44L44 30Z',
  pants: 'M35 26H65L70 102H54L50 58L46 102H30Z',
  gown: 'M40 22L35 54L18 108H82L65 54L60 22Q50 32 40 22Z',
}
const detail = (k: Kind, c: string): ReactNode => {
  const s = { stroke: c, strokeWidth: 0.8, fill: 'none' }
  switch (k) {
    case 'top': return <path d="M40 28Q50 38 60 28" {...s} />
    case 'dress': return <path d="M34 56H66M42 28L50 40L58 28" {...s} />
    case 'kurta': return <g><path d="M50 34V68M31 98H69" {...s} />{[42, 52, 62].map((y) => <circle key={y} cx="50" cy={y} r="1.1" fill={c} />)}</g>
    case 'jacket': return <g><path d="M44 30L50 44M56 30L50 44M50 44V100M31 90H41M59 90H69" {...s} />{[58, 70].map((y) => <circle key={y} cx="46" cy={y} r="1.3" fill={c} />)}</g>
    case 'pants': return <path d="M35 32H65M50 32V58M40 40V98" {...s} />
    case 'gown': return <path d="M36 54H64M28 98Q50 106 72 98M32 84Q50 92 68 84" {...s} />
  }
}

function Garment({ kind, tone, idx = 1 }: { kind: Kind; tone: string; idx?: number }) {
  const uid = useId().replace(/:/g, '')
  const [c1, c2, c3] = cloth[tone] ?? cloth.mustard
  const view = idx === 3 ? 'translate(-38 -30) scale(1.75)' : idx === 4 ? 'rotate(7 50 62)' : ''
  return (
    <g transform={view}>
      <defs><linearGradient id={`c${uid}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={c1} /><stop offset=".55" stopColor={c2} /><stop offset="1" stopColor={c3} /></linearGradient></defs>
      <path d="M50 18V12a3 3 0 1 1 3 3M50 18L20 38H80Z" fill="none" stroke="#9a948a" strokeWidth="1" />
      <path d={body[kind]} fill={`url(#c${uid})`} stroke={c3} strokeWidth=".6" strokeLinejoin="round" />
      <path d="M44 40V96M58 46V92" stroke="#fff" strokeOpacity=".22" strokeWidth="2" />
      {detail(kind, c3)}
    </g>
  )
}

const scenes: [Kind, string][][] = [
  [['dress', 'blush'], ['kurta', 'mustard'], ['jacket', 'indigo'], ['top', 'stone'], ['gown', 'indigo']],
  [['gown', 'blush'], ['dress', 'mustard'], ['kurta', 'indigo'], ['pants', 'stone'], ['top', 'blush']],
]

function Banner({ variant, className }: { variant: number; className: string }) {
  const items = scenes[Math.abs(variant) % 2]
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const banners = ['hero-1-new-collection.jpg', 'hero-2-mega-sale.jpg', 'hero-3-summer.jpg', 'hero-4-festive.jpg']
  const src = `${import.meta.env.BASE_URL}images/clothing-banners/${banners[Math.abs(variant - 1) % banners.length]}`
  return (
    <div className={`${className.includes('absolute') ? '' : 'relative'} overflow-hidden ${className}`} role="img" aria-label="Clothing banner"
      style={{ background: `linear-gradient(180deg, ${variant % 2 ? '#fbf1ee' : '#f7f3ea'}, ${variant % 2 ? '#eed4cf' : '#e6dcc4'})` }}>
      <svg viewBox="0 0 300 100" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <line x1="0" y1="9" x2="300" y2="9" stroke="#8d867b" strokeWidth="1.6" />
        {items.map(([k, t], i) => (
          <svg key={i} x={4 + i * 58} y={2} width="58" height="72.5" viewBox="0 0 100 125" overflow="visible"><Garment kind={k} tone={t} idx={2} /></svg>
        ))}
      </svg>
      {!failed && <img src={src} alt="" loading="eager" onLoad={() => setLoaded(true)} onError={() => setFailed(true)} className={`absolute inset-0 h-full w-full object-cover ${loaded ? 'opacity-100' : 'opacity-0'}`} />}
    </div>
  )
}

function ToneVisual({ id, className = '', onPhotoStatus }: { id: string; className?: string; iconSize?: number; onPhotoStatus?: (status: 'loaded' | 'error') => void }) {
  const [tone, n, kindRaw, pid] = id.split('-')
  const kind = (kindRaw as Kind) || 'dress'
  const [b1, b2] = bg[tone] ?? bg.mustard
  const [failed, setFailed] = useState(!!import.meta.env.VITE_PREVIEW)
  const [loaded, setLoaded] = useState(false)
  return (
    <div className={`${className.includes('absolute') ? '' : 'relative'} overflow-hidden ${className}`} role="img" aria-label={`${tone} ${kind}`}
      style={{ background: `radial-gradient(circle at 50% 40%, #fff 0%, ${b1} 50%, ${b2} 100%)` }}>
      <svg viewBox="0 0 100 125" preserveAspectRatio="xMidYMid meet" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <ellipse cx="50" cy="114" rx="28" ry="2.5" fill="#000" opacity=".08" />
        <Garment kind={kind} tone={tone} idx={Number(n) || 1} />
      </svg>
      {pid && !failed && (
        <img
          src={`${import.meta.env.BASE_URL}images/${pid}-${n}.jpg`}
          alt=""
          loading="lazy"
          onLoad={() => { setLoaded(true); onPhotoStatus?.('loaded') }}
          onError={() => { setFailed(true); onPhotoStatus?.('error') }}
          className={`absolute inset-0 h-full w-full object-cover ${loaded ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </div>
  )
}

function PhotoVisual({ refStr, className = '', onPhotoStatus }: { refStr: string; className?: string; iconSize?: number; onPhotoStatus?: (status: 'loaded' | 'error') => void }) {
  const src = useImageSrc(refStr)
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const base = `${className.includes('absolute') ? '' : 'relative'} overflow-hidden ${className}`
  if (!src || failed) {
    return <div className={`${base} bg-cream-200`} role="img" aria-label="Product image">
      <svg viewBox="0 0 100 125" className="absolute inset-0 h-full w-full opacity-20" aria-hidden="true"><rect x="28" y="28" width="44" height="56" rx="4" fill="none" stroke="#121212" strokeWidth="2" /><circle cx="40" cy="42" r="4" fill="#121212" /></svg>
    </div>
  }
  return (
    <div className={`${base} bg-cream-200`} role="img" aria-label="Product image">
      <img loading="lazy" src={src} alt="" onLoad={() => { setLoaded(true); onPhotoStatus?.('loaded') }} onError={() => { setFailed(true); onPhotoStatus?.('error') }}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`} />
    </div>
  )
}

/** Shows an uploaded/URL image when the ref is one, a banner scene, or built-in garment artwork. */
export default function Visual({ id, className = '', onPhotoStatus }: { id: string; className?: string; iconSize?: number; onPhotoStatus?: (status: 'loaded' | 'error') => void }) {
  if (!id) return <div className={`${className.includes('absolute') ? '' : 'relative'} overflow-hidden bg-cream-200 ${className}`} aria-hidden="true" />
  if (isDirectImageRef(id)) return <PhotoVisual refStr={id} className={className} onPhotoStatus={onPhotoStatus} />
  if (id.startsWith('banner')) return <Banner variant={Number(id.split('-')[1] ?? 1)} className={className} />
  return <ToneVisual id={id} className={className} onPhotoStatus={onPhotoStatus} />
}

