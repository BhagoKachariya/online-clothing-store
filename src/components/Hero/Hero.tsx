import { Link } from 'react-router-dom'
import Visual from '../Visual'

interface Props { image: string; heading: string; text: string; cta: string; to: string; height?: string; dark?: boolean }
export default function Hero({ image, heading, text, cta, to, height = 'min-h-[70vh]', dark = false }: Props) {
  return (
    <section className={`relative flex ${height} items-center justify-center overflow-hidden`}>
      <Visual id={image} className="absolute inset-0 h-full w-full" iconSize={140} />
      <div className={`absolute inset-0 ${dark ? 'bg-gradient-to-b from-black/40 via-black/45 to-black/55' : 'bg-cream/40'}`} />
      <div className={`relative z-10 px-6 text-center ${dark ? 'text-white' : 'text-ink'}`}>
        <h1 className={`mx-auto max-w-3xl text-4xl leading-tight md:text-6xl ${dark ? 'drop-shadow-sm' : ''}`}>{heading}</h1>
        <p className={`mx-auto mt-4 max-w-xl md:text-lg ${dark ? 'text-white/95 drop-shadow-sm' : ''}`}>{text}</p>
        <Link to={to} className={`mt-8 ${dark ? 'inline-flex items-center justify-center bg-cream px-8 py-3 text-sm tracking-wide text-ink transition hover:bg-ink hover:text-white' : 'btn'}`}>{cta}</Link>
      </div>
    </section>
  )
}

