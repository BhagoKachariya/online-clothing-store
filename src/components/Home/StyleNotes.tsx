import { useText } from '../../hooks/useContent'
import { useStyleNotes } from '../../hooks/useHome'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import ScrollReveal from '../ScrollReveal/ScrollReveal'
import Visual from '../Visual'
import { Collection } from '../../types'


const slugify = (value: string) =>
  value.toLowerCase().trim().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

function View({ collections, notes }: { collections: Collection[]; notes: any[] }) {
  const t = useText()
  const visible = notes
    .map((note) => ({
      note,
      collection: collections.find((c) => slugify(c.title) === note.collection || c.id === note.collection),
    }))
    .filter((item): item is { note: any; collection: Collection } => Boolean(item.collection))
  if (!visible.length) return null

  return (
    <section className="border-y border-ink/10 bg-cream-200 py-16 md:py-24" aria-labelledby="style-notes-heading">
      <div className="container-page">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <ScrollReveal>
            <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-ink/45">
              <span aria-hidden="true" className="h-px w-8 bg-[#a8802f]" />
              {t('StyleNotes.1')}
            </p>
            <h2 id="style-notes-heading" className="mt-4 font-serif text-4xl leading-[1.05] tracking-tight md:text-5xl">
              {t('StyleNotes.2')}
              <span className="block italic">{t('StyleNotes.3')}</span>
            </h2>
          </ScrollReveal>
          <ScrollReveal delay={100} className="max-w-sm md:text-right">
            <p className="text-sm leading-relaxed text-ink/60">
              {t('StyleNotes.4')}
            </p>
          </ScrollReveal>
        </div>

        <div className="mt-10 grid gap-x-6 gap-y-12 md:mt-12 md:grid-cols-3 md:gap-x-7">
          {visible.map(({ note, collection }, i) => (
            <ScrollReveal key={note.id} delay={i * 100} y={24}>
              <article className="group">
                <Link
                  to={`/collections/${collection.id}`}
                  className="block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
                >
                  <div className="relative overflow-hidden border border-ink/10 bg-cream-50">
                    <div className="aspect-[4/5] overflow-hidden">
                      <Visual
                        id={note.image}
                        className="h-full w-full transition-transform duration-[1100ms] ease-out group-hover:scale-[1.06] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                      />
                    </div>
                    <span className="absolute left-4 top-4 border border-ink/10 bg-cream/95 px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-ink/65 backdrop-blur-sm">
                      {t('StyleNotes.5')}{i + 1}
                    </span>
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-0 bg-gradient-to-t from-ink/95 via-ink/65 to-transparent p-5 pt-16 text-white opacity-100 transition-all duration-500 ease-out lg:translate-y-3 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100 lg:group-focus-within:translate-y-0 lg:group-focus-within:opacity-100 motion-reduce:transition-none">
                      <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-[#e2c47e]">{t('StyleNotes.6')}</p>
                      <p className="mt-2 font-serif text-lg italic leading-snug">{note.tip}</p>
                    </div>
                  </div>
                  <div className="mt-5 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-ink/45">
                    <span>{note.label}</span>
                    <span aria-hidden="true" className="h-px w-6 bg-[#a8802f]" />
                    <span>{note.occasion}</span>
                  </div>
                  <h3 className="mt-2 font-serif text-2xl leading-tight transition-colors duration-300 group-hover:text-ink/75 motion-reduce:transition-none md:text-[1.7rem]">
                    {note.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink/60">{note.text}</p>
                  <span className="mt-4 inline-flex items-center gap-2 border-b border-ink/25 pb-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-ink transition-colors duration-300 group-hover:border-ink motion-reduce:transition-none">
                    {note.cta}
                    <ArrowRight
                      size={13}
                      aria-hidden="true"
                      className="transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                    />
                  </span>
                </Link>
              </article>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  )
}

export default function StyleNotes(props: { collections: Collection[] }) {
  const notes = useStyleNotes()
  return notes.length ? <View {...props} notes={notes} /> : null
}

