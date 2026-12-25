import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Collection } from '../../types'
import Visual from '../Visual'
import { useProducts } from '../../context/ProductsAdminContext'

export default function CollectionCard({ c }: { c: Collection }) {
  const products = useProducts()
  const count = products.filter((p) => p.collection === c.id).length
  const imgCls = 'aspect-[4/5] w-full transition-transform duration-[1100ms] ease-out group-hover:scale-[1.05] motion-reduce:transition-none motion-reduce:group-hover:scale-100'
  return (
    <Link
      to={`/collections/${c.id}`}
      className="group block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
    >
      <div className="relative overflow-hidden rounded-2xl border border-ink/10 bg-cream-200 shadow-sm transition-shadow duration-500 group-hover:shadow-lg">
        {c.imageFile
          ? <img src={`${import.meta.env.BASE_URL}${c.imageFile}`} alt={c.title} loading="lazy" className={imgCls} />
          : <Visual id={c.image} className={imgCls} iconSize={64} />}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/25 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100 motion-reduce:transition-none"
        />
        {count > 0 && (
          <span className="absolute left-3 top-3 border border-ink/10 bg-cream/95 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.18em] text-ink/70 backdrop-blur-sm">
            {count} piece{count === 1 ? '' : 's'}
          </span>
        )}
      </div>
      <div className="mt-4 flex items-start justify-between gap-3 border-b border-ink/10 pb-4">
        <div className="min-w-0">
          <h3 className="font-serif text-2xl leading-tight">{c.title}</h3>
          {c.description && (
            <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-ink/55">{c.description}</p>
          )}
        </div>
          <span
            aria-hidden="true"
            className="mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ink/15 text-ink/65 transition-colors duration-300 group-hover:border-ink group-hover:bg-ink group-hover:text-white motion-reduce:transition-none"
          >
          <ArrowRight
            size={14}
            className="transition-transform duration-300 group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
          />
        </span>
      </div>
    </Link>
  )
}

