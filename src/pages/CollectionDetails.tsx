import { Link, useParams } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import ProductListing from '../components/ProductListing'
import ScrollReveal from '../components/ScrollReveal/ScrollReveal'
import { useCollections, useProducts } from '../context/ProductsAdminContext'
import { useCollectionsPage, useSite } from '../hooks/useHome'

export default function CollectionDetails() {
  const { id } = useParams()
  const collections = useCollections()
  const page = useCollectionsPage()
  const site = useSite()
  const c = collections.find((x) => x.id === id)
  const products = useProducts()
  if (!c) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="text-3xl">{page.notFoundTitle}</h1>
        <Link to="/collections" className="btn mt-6">{page.browseLabel}</Link>
      </div>
    )
  }
  return (
    <div>
      <section className="border-b border-ink/10 bg-cream-50">
        <div className="container-page py-10 md:py-14">
          <ScrollReveal>
            <nav aria-label="Breadcrumb">
              <ol className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-ink/45">
                <li>
                  <Link to="/" className="transition-colors hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink motion-reduce:transition-none">{site.nav?.home}</Link>
                </li>
                <li aria-hidden="true"><ChevronRight size={11} /></li>
                <li>
                  <Link to="/collections" className="transition-colors hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink motion-reduce:transition-none">{site.nav?.collections}</Link>
                </li>
                <li aria-hidden="true"><ChevronRight size={11} /></li>
                <li aria-current="page" className="text-ink/70">{c.title}</li>
              </ol>
            </nav>
          </ScrollReveal>
          <div className="mt-6 flex flex-col gap-5 md:mt-8 md:flex-row md:items-end md:justify-between">
            <ScrollReveal delay={80}>
              {page.kicker && (
                <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-ink/45">
                  <span aria-hidden="true" className="h-px w-8 bg-[#a8802f]" />
                  {page.kicker}
                </p>
              )}
              <h1 className="mt-4 font-serif text-5xl leading-[0.95] tracking-tight md:text-6xl">{c.title}</h1>
            </ScrollReveal>
            {c.description && (
              <ScrollReveal delay={160} className="max-w-sm md:text-right">
                <p className="text-sm leading-relaxed text-ink/65">{c.description}</p>
              </ScrollReveal>
            )}
          </div>
        </div>
      </section>
      <div className="container-page py-10 md:py-12">
        <ProductListing key={c.id} products={products.filter((p) => p.collection === c.id)} empty={page.collectionEmpty} />
      </div>
    </div>
  )
}

