import { useText } from '../hooks/useContent'
import { Link } from 'react-router-dom'
import { ArrowRight, Shirt, RotateCcw, ShieldCheck, Truck } from 'lucide-react'
import HeroCarousel from '../components/Hero/HeroCarousel'
import ProductGrid from '../components/ProductGrid/ProductGrid'
import CollectionCard from '../components/CollectionCard/CollectionCard'
import Testimonials from '../components/Testimonials/Testimonials'
import Newsletter from '../components/Newsletter/Newsletter'
import ScrollReveal from '../components/ScrollReveal/ScrollReveal'
import Visual from '../components/Visual'
import MarqueeBand from '../components/Home/MarqueeBand'
import StyleNotes from '../components/Home/StyleNotes'
import FabricLibrary from '../components/Home/FabricLibrary'
import WiderWardrobe from '../components/Home/WiderWardrobe'
import GoodToKnow from '../components/Home/GoodToKnow'
import {
  useBanners,
  useBestSellers,
  useCraft,
  useFeaturedProducts,
  useHomeFeatures,
  useHomeStats,
  usePromise,
  useShopCollections,
  useWiderWardrobe,
} from '../hooks/useHome'

const featureIcons = [Shirt, Truck, ShieldCheck, RotateCcw]

export default function Home() {
  const t = useText()
  const stats = useHomeStats()
  const features = useHomeFeatures()
  const collections = useShopCollections()
  const banners = useBanners()
  const featuredProducts = useFeaturedProducts()
  const bestSellers = useBestSellers()
  const railProducts = useWiderWardrobe()
  const craft = useCraft()
  const promise = usePromise()

  const heroSlides = banners.map((b) => ({
    id: b.id,
    heading: b.heading,
    text: b.text,
    cta: b.cta,
    to: b.to || '/collections',
    image: b.image,
  }))

  const craftContent = craft ?? {
    label: t('Home.5'),
    caption: t('Home.6'),
    kicker: t('Home.7'),
    heading: t('Home.8'),
    headingAccent: t('Home.9'),
    body: t('Home.10'),
    cta: t('Home.11'),
    secondaryCta: t('Home.12'),
    image: t('craftImage'),
    stats,
  }
  const craftStats = craftContent.stats ?? []

  const promiseContent = promise ?? {
    kicker: t('Home.17'),
    heading: t('Home.18'),
    body: t('Home.19'),
    features,
  }
  const promiseFeatures = (promise?.features?.length ? promise.features : features).map((f, i) => ({
    ...f,
    Icon: featureIcons[i % featureIcons.length],
  }))

  return (
    <>
      {heroSlides.length > 0 && <HeroCarousel slides={heroSlides} height="min-h-[85vh]" />}

      <MarqueeBand />

      <section className="container-page py-16">
        <ScrollReveal>
          <h2 className="text-center text-3xl md:text-4xl">{t('Home.1')}</h2>
          <p className="mx-auto mb-10 mt-2 max-w-xl text-center text-ink/70">{t('Home.2')}</p>
        </ScrollReveal>
        <ScrollReveal delay={100}>
          <ProductGrid products={featuredProducts} empty={t('Home.3')} />
        </ScrollReveal>
        <ScrollReveal delay={150} className="mt-10 text-center">
          <Link to="/collections" className="btn-outline">{t('Home.4')}</Link>
        </ScrollReveal>
      </section>

      <section className="overflow-hidden border-y border-ink/10 bg-cream-50 py-20 md:py-28">
        <div className="container-page">
          <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
            <ScrollReveal clip>
              <div className="relative mx-auto w-full max-w-md lg:mx-0 lg:max-w-lg">
                <div aria-hidden="true" className="absolute -bottom-4 -right-4 hidden h-full w-full border border-ink/15 sm:block" />
                <figure className="group relative m-0 border border-ink/10 bg-cream-200">
                  <div className="overflow-hidden">
                    <Visual
                      id={craftContent.image}
                      className="aspect-[4/5] w-full transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                      iconSize={120}
                    />
                  </div>
                  <figcaption className="absolute bottom-4 left-4 border border-ink/10 bg-cream/95 px-4 py-3 backdrop-blur-sm sm:bottom-6 sm:left-6">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-ink/45">{craftContent.label}</p>
                    <p className="mt-1 font-serif text-lg leading-none">{craftContent.caption}</p>
                  </figcaption>
                </figure>
              </div>
            </ScrollReveal>

            <ScrollReveal delay={120}>
              <div className="max-w-xl">
                <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-ink/45">
                  <span aria-hidden="true" className="h-px w-8 bg-[#a8802f]" />
                  {craftContent.kicker}
                </p>
                <h2 className="mt-5 font-serif text-4xl leading-[1.06] tracking-tight md:text-5xl">
                  {craftContent.heading}
                  <span className="block italic">{craftContent.headingAccent}</span>
                </h2>
                <p className="mt-6 text-base leading-relaxed text-ink/70">
                  {craftContent.body}
                </p>

                <dl className="mt-8 grid grid-cols-2 gap-y-6 border-y border-ink/10 py-6 sm:grid-cols-[1.35fr_1fr_1fr_1fr]">
                  {craftStats.map(({ value, label }, i) => (
                    <div
                      key={label}
                      className={
                        'min-w-0 sm:pl-5 ' +
                        (i === 0 ? 'sm:pl-0 ' : '') +
                        (i > 0 ? 'sm:border-l sm:border-ink/10' : '')
                      }
                    >
                      <dt className="whitespace-nowrap font-serif text-xl leading-none text-ink xl:text-2xl">{value}</dt>
                      <dd className="mt-2.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-ink/45">{label}</dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
                  <Link to="/about" className="btn group gap-2.5">
                    {craftContent.cta}
                    <ArrowRight
                      size={15}
                      aria-hidden="true"
                      className="transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                    />
                  </Link>
                  <Link
                    to="/collections"
                    className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink/70 underline decoration-ink/25 underline-offset-[6px] transition-colors hover:text-ink hover:decoration-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink motion-reduce:transition-none"
                  >
                    {craftContent.secondaryCta}
                  </Link>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {collections.length > 0 && (
        <section className="container-page py-16">
          <ScrollReveal>
            <h2 className="mb-10 text-center text-3xl md:text-4xl">{t('Home.13')}</h2>
          </ScrollReveal>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            {collections.map((c, i) => (
              <ScrollReveal key={c.id} delay={(i % 4) * 60}>
                <CollectionCard c={c} />
              </ScrollReveal>
            ))}
          </div>
        </section>
      )}

      {heroSlides.length > 0 && (() => {
        const banner = heroSlides[1] ?? heroSlides[0]
        return (
          <section className="container-page pb-16 md:pb-24" aria-labelledby="season-banner-heading">
            <div className="grid overflow-hidden bg-cream-200 md:grid-cols-2">
              <div className="relative aspect-[4/3] md:aspect-auto md:min-h-[460px]">
                <img src={banner.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-[80%_center]" />
              </div>
              <div className="flex flex-col items-center justify-center px-6 py-12 text-center md:items-start md:px-12 lg:px-16 md:text-left">
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-ink/55">{t('Home.14')}</p>
                <h2 id="season-banner-heading" className="mt-4 font-serif text-4xl leading-[1.08] tracking-tight text-ink lg:text-5xl">{banner.heading}</h2>
                <p className="mt-5 max-w-md text-base leading-relaxed text-ink/70">{banner.text}</p>
                <div className="mt-8 flex flex-wrap justify-center gap-3 md:justify-start">
                  <Link to={banner.to} className="btn">{banner.cta}</Link>
                  <Link to="/collections" className="btn-outline">{t('Home.15')}</Link>
                </div>
              </div>
            </div>
          </section>
        )
      })()}

      <StyleNotes collections={collections} />

      {bestSellers.length > 0 && (
        <section className="container-page py-16">
          <ScrollReveal>
            <h2 className="mb-10 text-center text-3xl md:text-4xl">{t('Home.16')}</h2>
          </ScrollReveal>
          <ScrollReveal delay={100}>
            <ProductGrid products={bestSellers.slice(0, 4)} />
          </ScrollReveal>
        </section>
      )}

      <FabricLibrary />

      {railProducts.length > 0 && <WiderWardrobe products={railProducts} />}

      <GoodToKnow />

      <section className="border-y border-ink/10 bg-cream-200 py-16 md:py-24" aria-labelledby="promise-heading">
        <div className="container-page">
          <ScrollReveal className="mx-auto max-w-2xl text-center">
            <p className="flex items-center justify-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-ink/45">
              <span aria-hidden="true" className="h-px w-8 bg-[#a8802f]" />
              {promiseContent.kicker}
              <span aria-hidden="true" className="h-px w-8 bg-[#a8802f]" />
            </p>
            <h2 id="promise-heading" className="mt-4 font-serif text-3xl leading-[1.08] tracking-tight md:text-4xl">
              {promiseContent.heading}
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-ink/65">
              {promiseContent.body}
            </p>
          </ScrollReveal>
          <div className="mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-0">
            {promiseFeatures.map(({ Icon, title, text }, i) => (
              <ScrollReveal
                key={title}
                delay={i * 80}
                className={`group text-center lg:px-6 ${i > 0 ? 'lg:border-l lg:border-ink/10' : ''}`}
              >
                <span
                  aria-hidden="true"
                  className="mx-auto inline-flex h-14 w-14 items-center justify-center border border-ink/15 bg-cream/70 text-ink transition-colors duration-300 group-hover:border-ink group-hover:bg-ink group-hover:text-white motion-reduce:transition-none"
                >
                  <Icon size={24} strokeWidth={1.2} />
                </span>
                <h3 className="mt-4 text-xl">{title}</h3>
                <p className="mx-auto mt-2 max-w-[16rem] text-sm leading-relaxed text-ink/65">{text}</p>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      <ScrollReveal>
        <Testimonials />
      </ScrollReveal>
      <ScrollReveal>
        <Newsletter />
      </ScrollReveal>
    </>
  )
}

