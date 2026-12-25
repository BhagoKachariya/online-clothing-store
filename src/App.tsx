import { lazy, Suspense, useEffect } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router-dom'
import AnnouncementBar from './components/AnnouncementBar/AnnouncementBar'
import Header from './components/Header/Header'
import Footer from './components/Footer/Footer'
const Home = lazy(() => import('./pages/Home'))
const Collections = lazy(() => import('./pages/Collections'))
const CollectionDetails = lazy(() => import('./pages/CollectionDetails'))
const ProductDetails = lazy(() => import('./pages/ProductDetails'))
const Cart = lazy(() => import('./pages/Cart'))
const Checkout = lazy(() => import('./pages/Checkout'))
const OrderConfirmation = lazy(() => import('./pages/OrderConfirmation'))
const Search = lazy(() => import('./pages/Search'))
const Wishlist = lazy(() => import('./pages/Wishlist'))
const About = lazy(() => import('./pages/About'))
const Contact = lazy(() => import('./pages/Contact'))
const Login = lazy(() => import('./pages/Login'))
const Account = lazy(() => import('./pages/Account'))
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'))
const AdminLayout = lazy(() => import('./components/Admin/AdminLayout'))
const Dashboard = lazy(() => import('./pages/admin/Dashboard'))
const Products = lazy(() => import('./pages/admin/Products'))
const ProductForm = lazy(() => import('./pages/admin/ProductForm'))
const CollectionsAdmin = lazy(() => import('./pages/admin/Collections'))
const Inventory = lazy(() => import('./pages/admin/Inventory'))
const Orders = lazy(() => import('./pages/admin/Orders'))
const OrderDetail = lazy(() => import('./pages/admin/OrderDetail'))
const Customers = lazy(() => import('./pages/admin/Customers'))
const CustomerDetail = lazy(() => import('./pages/admin/CustomerDetail'))
const Coupons = lazy(() => import('./pages/admin/Coupons'))
const Reviews = lazy(() => import('./pages/admin/Reviews'))
const Content = lazy(() => import('./pages/admin/Content'))
const PagesAdmin = lazy(() => import('./pages/admin/Pages'))
const Reports = lazy(() => import('./pages/admin/Reports'))
const Settings = lazy(() => import('./pages/admin/Settings'))
const Users = lazy(() => import('./pages/admin/Users'))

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
    <div className="storefront flex min-h-screen flex-col">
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
    <Suspense fallback={<div className="container-page py-24 text-center">Loading…</div>}>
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
    </Suspense>
  )
}

