import { useEffect } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router-dom'
import AnnouncementBar from './components/AnnouncementBar/AnnouncementBar'
import Header from './components/Header/Header'
import Footer from './components/Footer/Footer'
import Home from './pages/Home'
import Collections from './pages/Collections'
import CollectionDetails from './pages/CollectionDetails'
import ProductDetails from './pages/ProductDetails'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import OrderConfirmation from './pages/OrderConfirmation'
import Search from './pages/Search'
import Wishlist from './pages/Wishlist'
import About from './pages/About'
import Contact from './pages/Contact'
import Login from './pages/Login'
import Account from './pages/Account'
import AdminLogin from './pages/admin/AdminLogin'
import AdminLayout from './components/Admin/AdminLayout'
import Dashboard from './pages/admin/Dashboard'
import Products from './pages/admin/Products'
import ProductForm from './pages/admin/ProductForm'
import CollectionsAdmin from './pages/admin/Collections'
import Inventory from './pages/admin/Inventory'
import Orders from './pages/admin/Orders'
import OrderDetail from './pages/admin/OrderDetail'
import Customers from './pages/admin/Customers'
import CustomerDetail from './pages/admin/CustomerDetail'
import Coupons from './pages/admin/Coupons'
import Reviews from './pages/admin/Reviews'
import Content from './pages/admin/Content'
import PagesAdmin from './pages/admin/Pages'
import Reports from './pages/admin/Reports'
import Settings from './pages/admin/Settings'
import Users from './pages/admin/Users'

function PublicLayout() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) { window.scrollTo(0, 0); return }
    const id = decodeURIComponent(hash.slice(1))
    const t = window.setTimeout(() => {
      const el = document.getElementById(id)
      if (el) el.scrollIntoView({ block: 'start' })
      else window.scrollTo(0, 0)
    }, 0)
    return () => window.clearTimeout(t)
  }, [pathname, hash])
  return (
    <div className="storefront">
      <AnnouncementBar />
      <Header />
      <main>
        <div key={pathname} className="fade-in-page">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/collections" element={<Collections />} />
            <Route path="/collections/:id" element={<CollectionDetails />} />
            <Route path="/products/:id" element={<ProductDetails />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/order/:id" element={<OrderConfirmation />} />
            <Route path="/search" element={<Search />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/login" element={<Login />} />
            <Route path="/account" element={<Account />} />
            <Route path="*" element={<div className="container-page py-24 text-center"><h1 className="text-3xl">Page not found</h1><Link to="/" className="btn mt-6">Back to home</Link></div>} />
          </Routes>
        </div>
      </main>
      <Footer />
    </div>
  )
}

function AdminNotFound() {
  return (
    <div className="py-20 text-center">
      <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-ink/40">404</p>
      <h1 className="mt-3 text-3xl font-serif font-normal">Admin page not found</h1>
      <p className="mt-2 text-sm text-ink/60">The page you're looking for doesn't exist in the admin panel.</p>
      <Link to="/admin" className="mt-6 inline-flex items-center justify-center rounded-none border border-ink bg-ink px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-cream hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none">Back to dashboard</Link>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="products" element={<Products />} />
        <Route path="products/new" element={<ProductForm />} />
        <Route path="products/:id" element={<ProductForm />} />
        <Route path="collections" element={<CollectionsAdmin />} />
        <Route path="inventory" element={<Inventory />} />
        <Route path="orders" element={<Orders />} />
        <Route path="orders/:id" element={<OrderDetail />} />
        <Route path="customers" element={<Customers />} />
        <Route path="customers/:id" element={<CustomerDetail />} />
        <Route path="coupons" element={<Coupons />} />
        <Route path="reviews" element={<Reviews />} />
        <Route path="content" element={<Content />} />
        <Route path="pages" element={<PagesAdmin />} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<Settings />} />
        <Route path="users" element={<Users />} />
        <Route path="*" element={<AdminNotFound />} />
      </Route>
      <Route path="*" element={<PublicLayout />} />
    </Routes>
  )
}

