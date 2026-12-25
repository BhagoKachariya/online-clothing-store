import { useText } from '../../hooks/useContent'
import { useTestimonials } from '../../hooks/useHome'
import { Star } from 'lucide-react'

export default function Testimonials() {
  const t = useText()
  const reviews = useTestimonials()
  if (!reviews.length) return null
  return (
    <section className="container-page py-16">
      <h2 className="mb-10 text-center text-3xl md:text-4xl">{t('Testimonials.1')}</h2>
      <div className="grid gap-6 md:grid-cols-3">
        {reviews.map((r) => (
          <figure key={r.id} className="border border-ink/10 p-6 text-center">
            <div className="flex justify-center gap-1" aria-label={`${r.stars} out of 5 stars`}>
              {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={16} fill={n <= r.stars ? '#a8802f' : 'none'} color="#a8802f" />)}
            </div>
            <blockquote className="mt-4 text-ink/80">“{r.text}”</blockquote>
            <figcaption className="mt-4 font-semibold">{r.name}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}
