import { Link } from 'react-router-dom'
import Visual from '../components/Visual'
import { useAbout } from '../hooks/useHome'

export default function About() {
  const about = useAbout()
  const body = (Array.isArray(about.body) ? about.body : about.body ? [about.body] : []).filter((p) => p.trim())
  return (
    <div className="container-page py-12">
      {about.kicker && (
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-ink/45">{about.kicker}</p>
      )}
      <h1 className="text-4xl">{about.heading}</h1>
      <div className="mt-8 grid items-center gap-10 md:grid-cols-2">
        <Visual id={about.image ?? ''} className="aspect-[4/3] w-full" iconSize={100} />
        <div className="space-y-4 text-ink/80">
          {body.map((text, i) => <p key={i}>{text}</p>)}
          {about.ctaLabel && (
            <Link to={about.ctaTo || '/collections'} className="btn mt-2">{about.ctaLabel}</Link>
          )}
        </div>
      </div>
    </div>
  )
}
