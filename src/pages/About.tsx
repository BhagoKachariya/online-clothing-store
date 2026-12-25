import { Link } from 'react-router-dom'
import { RefreshCw, ShieldCheck, Truck } from 'lucide-react'
import Visual from '../components/Visual'
import { useAbout } from '../hooks/useHome'

const values = [
  { Icon: Truck, title: 'Thoughtful delivery', text: 'Care-packed delivery with clear tracking and a reliable arrival window.' },
  { Icon: ShieldCheck, title: 'Secure & honest', text: 'Secure payments and straightforward product details, so you know what you are buying.' },
  { Icon: RefreshCw, title: 'Easy returns', text: 'Simple returns and exchanges if the fit or style is not quite right.' },
]

export default function About() {
  const about = useAbout()
  const body = (Array.isArray(about.body) ? about.body : about.body ? [about.body] : []).filter((p) => p.trim())
  return (
    <div className="container-page py-12 md:py-16">
      <section className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
        <div className="order-2 md:order-1">
          {about.kicker && (
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink/45">{about.kicker}</p>
          )}
          <h1 className="mt-3 text-left text-4xl font-normal md:text-5xl">{about.heading}</h1>
          <div className="mt-5 space-y-4 text-ink/75">
            {body.map((text, i) => <p key={i}>{text}</p>)}
          </div>
          {about.ctaLabel && (
            <Link to={about.ctaTo || '/collections'} className="btn mt-6">{about.ctaLabel}</Link>
          )}
        </div>
        <div className="order-1 md:order-2">
          <Visual id={about.image ?? ''} className="aspect-[4/5] w-full rounded" iconSize={100} />
        </div>
      </section>

      <section className="mt-16 grid gap-4 sm:grid-cols-3">
        {values.map(({ Icon, title, text }) => (
          <div key={title} className="rounded-2xl border border-ink/10 bg-cream p-5 transition-colors duration-300 hover:border-ink/20">
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-ink/10 bg-cream-50 text-ink/70">
              <Icon size={18} aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-left font-serif text-xl">{title}</h2>
            <p className="mt-1.5 text-sm leading-6 text-ink/60">{text}</p>
          </div>
        ))}
      </section>

      <section className="mt-16 rounded-2xl border border-ink/10 bg-cream-50 px-6 py-10 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink/45">Made for everyday ease</p>
        <h2 className="mt-3 text-3xl">Discover pieces made for you</h2>
        <Link to="/collections" className="btn mt-6">Shop the collection</Link>
      </section>
    </div>
  )
}
