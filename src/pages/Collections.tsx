import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import CollectionCard from '../components/CollectionCard/CollectionCard'
import ScrollReveal from '../components/ScrollReveal/ScrollReveal'
import { useCollections } from '../context/ProductsAdminContext'
import { useCollectionsPage, useSite } from '../hooks/useHome'

export default function Collections() {
  const collections = useCollections()
  const page = useCollectionsPage()
  const site = useSite()
  return (
    <div>
      <section className="border-b border-ink/10 bg-cream-50">
        <div className="container-page py-10 md:py-16">
          <ScrollReveal>
            <nav aria-label="Breadcrumb">
              <ol className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-ink/45">
                <li>
                  <Link
                    to="/"
                    className="transition-colors hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink motion-reduce:transition-none"
                  >
                    {site.nav?.home}
                  </Link>
                </li>
                <li aria-hidden="true"><ChevronRight size={11} /></li>
                <li aria-current="page" className="text-ink/70">{site.nav?.collections}</li>
              </ol>
            </nav>
          </ScrollReveal>

          <div className="mt-6 flex flex-col gap-6 md:mt-8 md:flex-row md:items-end md:justify-between">
            <ScrollReveal delay={80}>
              {page.kicker && (
                <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-ink/45">
                  <span aria-hidden="true" className="h-px w-8 bg-[#a8802f]" />
                  {page.kicker}
                </p>
              )}
              <h1 className="mt-4 font-serif text-5xl leading-[0.95] tracking-tight md:text-6xl">{page.heading}</h1>
            </ScrollReveal>
            {collections.length > 0 && page.summary && (
              <ScrollReveal delay={160} className="max-w-sm md:text-right">
                <p className="text-sm leading-relaxed text-ink/60">
                  {collections.length} {page.summary}
                </p>
              </ScrollReveal>
            )}
          </div>
        </div>
      </section>

      <section className="container-page py-12 md:py-16">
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

