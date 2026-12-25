import { Product } from '../../types'
import ProductCard from '../ProductCard/ProductCard'
import ScrollReveal from '../ScrollReveal/ScrollReveal'

export default function ProductGrid({ products, empty = 'No products found.' }: { products: Product[]; empty?: string }) {
  if (!products.length) return <p className="py-16 text-center text-ink/60">{empty}</p>
  return (
    <div className="grid grid-cols-2 items-stretch gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
      {products.map((p, i) => (
        <ScrollReveal key={p.id} delay={Math.min(i, 6) * 60} y={18}>
          <ProductCard product={p} />
        </ScrollReveal>
      ))}
    </div>
  )
}
