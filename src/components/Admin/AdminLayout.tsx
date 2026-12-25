import { useToast } from './ui'
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Package, FolderKanban, Boxes, ShoppingBag, Users, Ticket, Star,
  FileText, BarChart3, Settings, UserCog, LogOut, Menu, X, ExternalLink, Plus, Globe,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useTable } from '../../hooks/useTable'
import { Portal, useDialog } from '../Overlay/Overlay'
import { cx } from './ui'

type BadgeKey = 'pendingOrders' | 'pendingReviews' | 'lowStock'

const groups: { label: string; links: { to: string; label: string; icon: typeof Package; end?: boolean; badge?: BadgeKey }[] }[] = [
  { label: 'Overview', links: [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true }] },
  {
    label: 'Catalogue',
    links: [
      { to: '/admin/products', label: 'Products', icon: Package },
      { to: '/admin/collections', label: 'Collections', icon: FolderKanban },
      { to: '/admin/inventory', label: 'Inventory', icon: Boxes, badge: 'lowStock' },
    ],
  },
  {
    label: 'Sales',
    links: [
      { to: '/admin/orders', label: 'Orders', icon: ShoppingBag, badge: 'pendingOrders' },
      { to: '/admin/customers', label: 'Customers', icon: Users },
    ],
  },
  {
    label: 'Marketing',
    links: [
      { to: '/admin/coupons', label: 'Coupons', icon: Ticket },
      { to: '/admin/reviews', label: 'Reviews', icon: Star, badge: 'pendingReviews' },
    ],
  },
  {
    label: 'Content',
    links: [
      { to: '/admin/content', label: 'Store content', icon: FileText },
      { to: '/admin/pages', label: 'Pages & site text', icon: Globe },
      { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
    ],
  },
  {
    label: 'System',
    links: [
      { to: '/admin/settings', label: 'Settings', icon: Settings },
      { to: '/admin/users', label: 'Admin users', icon: UserCog },
    ],
  },
]

const BADGE_SR: Record<BadgeKey, string> = {
  pendingOrders: 'awaiting fulfilment',
  pendingReviews: 'pending reviews',
  lowStock: 'low stock alerts',
}

const iconBtnCls = 'inline-flex shrink-0 items-center justify-center rounded-none p-2 text-ink/70 transition hover:bg-ink/5 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none'

export default function AdminLayout() {
  const { user, logout, isAuthenticated } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const { toast: notify } = useToast()
  useEffect(() => {
    const onError = (e: PromiseRejectionEvent) => notify(e.reason?.message || 'Request failed.', 'error')
    window.addEventListener('unhandledrejection', onError)
    return () => window.removeEventListener('unhandledrejection', onError)
  }, [notify])
  const [open, setOpen] = useState(false)
  const mobilePanelRef = useRef<HTMLElement>(null)
  const mainRef = useRef<HTMLElement>(null)
  const firstRoute = useRef(true)
  const orders = useTable('orders')
  const reviews = useTable('reviews')
  const products = useTable('products')
  const settings = useTable('settings')
  const logo = settings.logo || '/images/logo/aurelia-logo.png'

  useDialog(open, () => setOpen(false), mobilePanelRef)

  // Reset scroll + close the drawer on navigation; move focus to content for keyboard/SR users.
  useEffect(() => {
    setOpen(false)
    const main = mainRef.current
    if (main) main.scrollTop = 0
    if (firstRoute.current) { firstRoute.current = false; return }
    main?.focus({ preventScroll: true })
  }, [location.pathname])

  // Close the drawer if the viewport grows to desktop while it is open.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const onChange = () => { if (mq.matches) setOpen(false) }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  if (!isAuthenticated()) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />

  const counts: Record<BadgeKey, number> = {
    pendingOrders: orders.filter((o) => o.status === 'pending' || o.status === 'paid' || o.status === 'packed').length,
    pendingReviews: reviews.filter((r) => r.status === 'pending').length,
    lowStock: products.reduce((n, p) => {
      if (!p.variants || !p.variants.length) return n + (p.stock <= settings.lowStockThreshold ? 1 : 0)
      return n + p.variants.filter((v) => v.stock <= settings.lowStockThreshold).length
    }, 0),
  }

  const routeTitles: Record<string, string> = {
    '/admin': 'Dashboard',
    '/admin/products': 'Products',
    '/admin/products/new': 'New product',
    '/admin/collections': 'Collections',
    '/admin/inventory': 'Inventory',
    '/admin/orders': 'Orders',
    '/admin/customers': 'Customers',
    '/admin/coupons': 'Coupons',
    '/admin/reviews': 'Reviews',
    '/admin/content': 'Store content',
    '/admin/pages': 'Pages & site text',
    '/admin/reports': 'Reports',
    '/admin/settings': 'Settings',
    '/admin/users': 'Admin users',
  }
  const pageTitle = routeTitles[location.pathname] || location.pathname.split('/').filter(Boolean).pop()?.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || 'Dashboard'

  const doLogout = () => { logout(); navigate('/admin/login') }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-ink/10 px-5">
        <Link to="/admin" className="block rounded-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink" onClick={() => setOpen(false)}>
          <img src={logo} alt={settings.storeName} className="h-9 w-auto" />
        </Link>
        <button type="button" className={cx(iconBtnCls, 'lg:hidden')} aria-label="Close sidebar" onClick={() => setOpen(false)}><X size={20} /></button>
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5" aria-label="Admin">
        {groups.map((g) => (
          <div key={g.label}>
            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-ink/40">{g.label}</p>
            <div className="space-y-0.5">
              {g.links.map((l) => {
                const Icon = l.icon
                const n = l.badge ? counts[l.badge] : 0
                return (
                  <NavLink
                    key={l.to}
                    to={l.to}
                    end={l.end}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) => cx(
                      'flex items-center gap-3 rounded-none px-3 py-2.5 text-sm tracking-wide transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none',
                      isActive ? 'bg-ink font-medium text-white' : 'text-ink/70 hover:bg-ink/[0.04] hover:text-ink',
                    )}
                  >
                    <Icon size={16} strokeWidth={1.6} className="shrink-0" aria-hidden="true" />
                    <span className="flex-1">{l.label}</span>
                    {n > 0 && l.badge && (
                      <>
                        <span aria-hidden="true" className="rounded-none bg-sale px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">{n > 99 ? '99+' : n}</span>
                        <span className="sr-only">, {n} {BADGE_SR[l.badge]}</span>
                      </>
                    )}
                  </NavLink>
                )
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="shrink-0 border-t border-ink/10 p-3">
        <div className="mb-1 border-b border-ink/10 px-3 pb-3 pt-1">
          <p className="truncate font-serif text-lg leading-tight">{user?.name}</p>
          <p className="mt-0.5 truncate text-[11px] text-ink/50">{user?.email} · {user?.role}</p>
        </div>
        <button type="button" onClick={doLogout} className="flex w-full items-center gap-3 rounded-none px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-sale transition hover:bg-sale/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sale motion-reduce:transition-none">
          <LogOut size={15} aria-hidden="true" /> Sign out
        </button>
      </div>
    </div>
  )

  return (
    <div className="admin-scope flex h-screen overflow-hidden bg-[#f6f4f0]">
      <a
        href="#admin-main"
        onClick={(e) => { e.preventDefault(); const main = mainRef.current; if (main) { main.scrollTop = 0; main.focus() } }}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[400] focus:rounded-none focus:bg-ink focus:px-4 focus:py-2 focus:text-[11px] focus:font-semibold focus:uppercase focus:tracking-[0.14em] focus:text-white"
      >
        Skip to content
      </a>

      <aside className="hidden w-64 shrink-0 border-r border-ink/10 bg-white lg:block print:hidden">{sidebar}</aside>

      <Portal>
        <div
          className={cx('fixed inset-0 z-40 bg-black/35 transition-[opacity,visibility] duration-200 ease-out motion-reduce:transition-none lg:hidden', open ? 'visible opacity-100' : 'invisible opacity-0')}
          aria-hidden="true"
          onClick={() => setOpen(false)}
        />
        <aside
          ref={mobilePanelRef}
          id="admin-sidebar"
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation"
          aria-hidden={!open}
          className={cx(
            'fixed inset-y-0 left-0 z-50 w-64 max-w-[85vw] border-r border-ink/10 bg-white shadow-xl transition-[transform,visibility] duration-200 ease-out motion-reduce:transition-none lg:hidden print:hidden',
            open ? 'visible translate-x-0' : 'invisible -translate-x-full',
          )}
        >
          {sidebar}
        </aside>
      </Portal>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-ink/10 bg-white px-4 sm:px-6 lg:px-8 print:hidden">
          <button
            type="button"
            className={cx(iconBtnCls, '-ml-1 lg:hidden')}
            aria-label="Open sidebar"
            aria-controls="admin-sidebar"
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            <Menu size={20} />
          </button>
          <img src={logo} alt={settings.storeName} className="h-8 w-auto lg:hidden" />
          <h1 className="hidden text-left font-serif text-lg tracking-wide text-ink lg:block">{pageTitle}</h1>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden text-sm text-ink/60 sm:inline">{user?.name}</span>
            <button
              type="button"
              onClick={doLogout}
              className="inline-flex items-center gap-1.5 rounded-none border border-ink/25 bg-white px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink transition hover:border-ink hover:bg-ink hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none"
            >
              <LogOut size={13} aria-hidden="true" /> <span className="hidden sm:inline">Sign out</span>
            </button>
            <Link
              to="/"
              target="_blank"
              rel="noreferrer"
              aria-label="View storefront (opens in a new tab)"
              className="inline-flex items-center gap-1.5 rounded-none border border-ink/25 bg-white px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink transition hover:border-ink hover:bg-ink hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none"
            >
              <ExternalLink size={13} aria-hidden="true" /> <span className="hidden sm:inline">View store</span>
            </Link>
            <Link
              to="/admin/products/new"
              className="inline-flex items-center gap-1.5 rounded-none border border-ink bg-ink px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-white hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none"
            >
              <Plus size={14} aria-hidden="true" /> Add product
            </Link>
          </div>
        </header>
        <main id="admin-main" ref={mainRef} tabIndex={-1} className="relative min-h-0 flex-1 overflow-y-auto p-4 outline-none sm:p-6 lg:p-8">
          <div className="mx-auto w-full max-w-[1300px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
