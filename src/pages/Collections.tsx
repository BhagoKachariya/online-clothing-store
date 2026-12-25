import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import CollectionCard from '../components/CollectionCard/CollectionCard'
import ScrollReveal from '../components/ScrollReveal/ScrollReveal'
import { useCollections } from '../context/ProductsAdminContext'
import { useCollectionsPage, useSite } from '../hooks/useHome'
import Visual from '../components/Visual'

export default function Collections() {
  const collections = useCollections()
  const page = useCollectionsPage()
  const site = useSite()
  const kicker = page.kicker || 'THE AURELIA WARDROBE'
  const heading = page.heading || 'Collections'
  const subtitle = page.summary || 'Discover timeless styles for every occasion.'
  return (
    <div>
      <section className="border-b border-ink/10 bg-cream-50">
        <div className="container-page py-6 md:py-10">
          <ScrollReveal>
            <nav aria-label="Breadcrumb">
              <ol className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-ink/45">
                <li>
                  <Link to="/" className="transition-colors hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink motion-reduce:transition-none">
                    {site.nav?.home}
                  </Link>
                </li>
                <li aria-hidden="true"><ChevronRight size={11} /></li>
                <li aria-current="page" className="text-ink/70">{site.nav?.collections}</li>
              </ol>
            </nav>
          </ScrollReveal>

          <div className="mt-5">
            <ScrollReveal delay={80}>
              <div className="relative overflow-hidden rounded-2xl border border-ink/10">
                <Visual id="banner-1" className="aspect-[16/9] w-full md:aspect-[21/9]" iconSize={100} />
                <div className="absolute bottom-4 left-4 right-4 rounded-2xl border border-ink/10 bg-cream/90 p-4 shadow-lg backdrop-blur sm:left-auto sm:right-4 sm:w-72">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-ink/45">Curated edit</p>
                  <p className="mt-1 font-serif text-2xl leading-tight">{collections.length} collections</p>
                  <p className="mt-1 text-xs text-ink/55">Explore silhouettes designed for everyday elegance.</p>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal delay={160} className="mt-5">
              <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-ink/45">
                <span aria-hidden="true" className="h-px w-8 bg-[#a8802f]" />
                {kicker}
              </p>
              <h1 className="mt-3 font-serif text-5xl leading-[0.95] tracking-tight md:text-6xl">{heading}</h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink/60">{subtitle}</p>
            </ScrollReveal>
          </div>
        </div>
      </section>

      <section className="container-page py-8 md:py-12">
        {collections.length === 0 ? (
          <ScrollReveal>
            <div className="mx-auto max-w-md border border-dashed border-ink/15 px-6 py-16 text-center">
              <p className="font-serif text-2xl">{page.emptyTitle}</p>
              <p className="mt-2 text-sm text-ink/60">{page.emptyText}</p>
              <Link to="/" className="btn mt-6">{page.backHome}</Link>
            </div>
          </ScrollReveal>
        ) : (
          <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-4">
            {collections.map((c, i) => (
              <ScrollReveal key={c.id} delay={(i % 4) * 90} y={22}>
                <CollectionCard c={c} />
              </ScrollReveal>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
