import { Link } from 'react-router-dom'
import ProductGrid from '../components/ProductGrid/ProductGrid'
import { useWishlist } from '../context/WishlistContext'
import { useProducts } from '../context/ProductsAdminContext'

export default function Wishlist() {
  const { ids } = useWishlist()
  const products = useProducts()
  const list = products.filter((p) => ids.includes(p.id))
  return (
    <div className="container-page py-12">
      <h1 className="mb-8 text-4xl">Wishlist</h1>
      {list.length ? <ProductGrid products={list} /> : (
        <div className="py-16 text-center"><p className="mb-6 text-ink/70">Tap the heart on any piece to save it here.</p><Link to="/collections" className="btn">Browse collections</Link></div>
      )}
    </div>
  )
}
