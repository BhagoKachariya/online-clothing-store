import { useText } from '../../hooks/useContent'
import { useFabricLibrary } from '../../hooks/useHome'
import { KeyboardEvent, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import ScrollReveal from '../ScrollReveal/ScrollReveal'


function View({ stories }: { stories: any[] }) {
  const t = useText()
  const [active, setActive] = useState(0)
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const story = stories[active]

  const onTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    let next = -1
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (i + 1) % stories.length
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (i - 1 + stories.length) % stories.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = stories.length - 1
    if (next >= 0) {
      e.preventDefault()
      setActive(next)
      tabRefs.current[next]?.focus()
    }
  }

  return (
    <section className="border-y border-ink bg-ink py-16 text-[#f6f4f0] md:py-24" aria-labelledby="fabric-heading">
      <div className="container-page">
        <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-16">
          <ScrollReveal className="lg:col-span-6 lg:pt-4">
            <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-white/45">
              <span aria-hidden="true" className="h-px w-8 bg-[#d8b86a]" />
              {t('FabricLibrary.1')}
            </p>
            <h2 id="fabric-heading" className="mt-4 font-serif text-4xl leading-[1.05] tracking-tight text-white md:text-5xl">
              {t('FabricLibrary.2')}
              <span className="block italic">{t('FabricLibrary.3')}</span>
            </h2>
            <p className="mt-5 max-w-md text-base leading-relaxed text-white/65">
              {t('FabricLibrary.4')}
            </p>

            <div
              role="tablist"
              aria-label="Fabric library"
              aria-orientation="vertical"
              className="mt-8 grid grid-cols-2 gap-x-5 border-t border-white/15 sm:grid-cols-4 lg:grid-cols-1 lg:gap-x-0"
            >
              {stories.map((s, i) => {
                const selected = active === i
                return (
                  <button
                    key={s.id}
                    ref={(el) => { tabRefs.current[i] = el }}
                    type="button"
                    role="tab"
                    id={`fabric-tab-${s.id}`}
                    aria-selected={selected}
                    aria-controls="fabric-panel"
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setActive(i)}
                    onKeyDown={(e) => onTabKeyDown(e, i)}
                    className={`group relative border-b border-white/10 py-4 text-left transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e2c47e] motion-reduce:transition-none lg:py-5 ${
                      selected ? 'text-white' : 'text-white/45 hover:text-white/80'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute bottom-[-1px] left-0 h-px bg-[#d8b86a] transition-[width] duration-500 ease-out motion-reduce:transition-none ${
                        selected ? 'w-full' : 'w-0'
                      }`}
                    />
                    <span className="flex items-baseline gap-3 lg:gap-5">
                      <span className={`font-serif text-sm transition-colors duration-300 motion-reduce:transition-none lg:text-base ${selected ? 'text-[#d8b86a]' : 'text-white/35'}`}>
                        {t('FabricLibrary.5')}{i + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-serif text-xl leading-none lg:text-2xl">{s.name}</span>
                        <span className="mt-1.5 hidden text-[9px] font-semibold uppercase tracking-[0.18em] opacity-60 lg:block">{s.kicker}</span>
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>

            <p className="mt-6 hidden max-w-sm text-xs leading-relaxed text-white/40 lg:block">
              {t('FabricLibrary.6')}
            </p>
          </ScrollReveal>

          <ScrollReveal delay={120} className="lg:col-span-6">
            <div role="tabpanel" id="fabric-panel" aria-labelledby={`fabric-tab-${story.id}`}>
              <div className="relative mx-auto w-full max-w-[460px] lg:ml-auto">
                <div aria-hidden="true" className="absolute -bottom-4 -right-4 hidden h-full w-full border border-white/20 sm:block" />
                <figure className="relative m-0 border border-white/15 bg-cream/[0.03]">
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-cream-200">
                    {stories.map((s, i) => (
                      <div
                        key={s.id}
                        aria-hidden={i !== active}
                        className={`absolute inset-0 transition-[opacity,transform] duration-[900ms] ease-out motion-reduce:transition-none ${
                          i === active ? 'scale-100 opacity-100' : 'scale-[1.04] opacity-0'
                        }`}
                      >
                        <img
                          src={`${import.meta.env.BASE_URL}${s.image.replace(/^\//, '')}`}
                          alt={i === active ? `${s.kicker} â€” ${s.title}` : ''}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ))}
                    <span className="absolute left-4 top-4 border border-ink/10 bg-cream/95 px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-ink/65 backdrop-blur-sm">
                      {t('FabricLibrary.7')}{active + 1}{' '}{t('FabricLibrary.8')}{stories.length}
                    </span>
                  </div>
                  <figcaption className="border-t border-white/15 bg-cream-50 p-5 text-ink sm:p-6">
                    <div key={story.id} className="animate-hero-text">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-ink/45">{story.kicker}</p>
                      <h3 className="mt-1.5 font-serif text-2xl leading-tight">{story.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-ink/65">{story.description}</p>
                      <div className="mt-4 flex flex-col gap-3 border-t border-ink/10 pt-4 xl:flex-row xl:flex-wrap xl:items-center xl:justify-between xl:gap-x-4">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink/45">{story.facts}</p>
                        <Link
                          to={story.to}
                          className="group inline-flex shrink-0 items-center gap-2 self-start text-[11px] font-semibold uppercase tracking-[0.18em] text-ink underline decoration-ink/25 underline-offset-[6px] transition-colors hover:decoration-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink motion-reduce:transition-none xl:self-auto"
                        >
                          {story.cta}
                          <ArrowRight
                            size={13}
                            aria-hidden="true"
                            className="transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                          />
                        </Link>
                      </div>
                    </div>
                  </figcaption>
                </figure>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  )
}

export default function FabricLibrary() {
  const stories = useFabricLibrary()
  return stories.length ? <View stories={stories} /> : null
}

