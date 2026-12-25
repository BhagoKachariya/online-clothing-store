import { FormEvent, useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react'
import { useCart } from '../../context/CartContext'
import { useWishlist } from '../../context/WishlistContext'
import { useCustomerAuth } from '../../context/CustomerAuthContext'
import { useCollections } from '../../context/ProductsAdminContext'
import { useTable } from '../../hooks/useTable'
import { useSite } from '../../hooks/useHome'
import MiniCartDrawer from '../MiniCart/MiniCartDrawer'
import CartToast from '../CartToast/CartToast'
import { Portal, useDialog } from '../Overlay/Overlay'

const icon = 'relative h-9 w-9 items-center justify-center border border-transparent text-ink/80 transition-[color,background-color,border-color,transform] duration-200 hover:border-ink/15 hover:bg-cream-200 hover:text-ink active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none md:h-10 md:w-10'
const badge = 'absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-ink px-1 text-[10px] leading-none text-white ring-2 ring-white transition-transform duration-200 motion-reduce:transition-none'

export default function Header() {
  const [open, setOpen] = useState(false)
  const [searching, setSearching] = useState(false)
  const [q, setQ] = useState('')
  const [drawer, setDrawer] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [progress, setProgress] = useState(0)
  const [cartPulse, setCartPulse] = useState(false)
  const { count } = useCart()
  const wish = useWishlist()
  const { user } = useCustomerAuth()
  const collections = useCollections()
  const settings = useTable('settings')
  const site = useSite()
  const navLabels = site.nav ?? {}
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const prevCount = useRef(count)
  const searchBtnRef = useRef<HTMLButtonElement>(null)
  const menuPanelRef = useRef<HTMLDivElement>(null)
  const menuCloseRef = useRef<HTMLButtonElement>(null)

  const closeMenu = useCallback(() => setOpen(false), [])
  const closeDrawer = useCallback(() => setDrawer(false), [])
  useDialog(open, closeMenu, menuPanelRef, menuCloseRef)

  const nav = [
    { to: '/', label: navLabels.home ?? '', end: true },
    { to: '/collections', label: navLabels.collections ?? '', end: true },
    ...collections.slice(0, 3).map((c) => ({ to: `/collections/${c.id}`, label: c.title, end: false })),
    { to: '/about', label: navLabels.about ?? '', end: false },
    { to: '/contact', label: navLabels.contact ?? '', end: false },
  ]
  const mobileNav = [
    ...nav,
    { to: '/wishlist', label: navLabels.wishlist ?? '' },
    { to: '/cart', label: navLabels.cart ?? '' },
    { to: user ? '/account' : '/login', label: user ? (navLabels.account ?? '') : (navLabels.signIn ?? '') },
  ]

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 10)
      const max = document.documentElement.scrollHeight - window.innerHeight
      setProgress(max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  useEffect(() => {
    setOpen(false)
    setDrawer(false)
    setSearching(false)
  }, [pathname])

  useEffect(() => {
    if (count > prevCount.current) {
      setCartPulse(true)
      const t = window.setTimeout(() => setCartPulse(false), 280)
      prevCount.current = count
      return () => window.clearTimeout(t)
    }
    prevCount.current = count
  }, [count])

  const closeSearch = () => {
    setSearching(false)
    window.requestAnimationFrame(() => searchBtnRef.current?.focus())
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const term = q.trim()
    setSearching(false)
    navigate(term ? `/search?q=${encodeURIComponent(term)}` : '/search')
  }

  return (
    <>
      <CartToast />
      <header className={`sticky top-0 z-40 border-b border-ink/10 transition-[background-color,box-shadow,backdrop-filter] duration-300 ease-out motion-reduce:transition-none ${scrolled ? 'bg-cream/90 shadow-[0_14px_32px_-26px_rgba(18,18,18,0.5)] backdrop-blur-md' : 'bg-cream'}`}>
        <div className="container-page flex h-16 items-center justify-between gap-2 sm:gap-4 md:h-20">
          <button
            type="button"
            className={`${icon} inline-flex xl:hidden`}
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen(true)}
          >
            <Menu size={20} strokeWidth={1.6} />
          </button>

          <Link to="/" aria-label={`${settings.storeName} — home`} className="group shrink-0 text-center leading-none md:text-left">
            <span className="block whitespace-nowrap font-serif text-[1.35rem] font-medium tracking-[0.2em] transition-colors duration-200 group-hover:text-ink/75 motion-reduce:transition-none sm:text-2xl md:text-[1.7rem]">{settings.storeName.toUpperCase()}</span>
            <span className="mt-1 block pl-[0.34em] text-[7px] font-semibold uppercase tracking-[0.34em] text-ink/40 transition-colors duration-200 group-hover:text-[#a8802f] motion-reduce:transition-none sm:text-[8px] md:pl-0">{site.headerTagline ?? ''}</span>
          </Link>

          <nav className="hidden items-center gap-7 xl:flex" aria-label="Main">
            {nav.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  `group relative whitespace-nowrap py-2 text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink motion-reduce:transition-none ${
                    isActive ? 'text-ink' : 'text-ink/60 hover:text-ink'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="block max-w-[8rem] truncate">{n.label}</span>
                    <span
                      aria-hidden="true"
                      className={`absolute -bottom-0.5 left-0 h-px w-full origin-left bg-[#a8802f] transition-transform duration-300 ease-out motion-reduce:transition-none ${
                        isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                      }`}
                    />
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
            <button
              ref={searchBtnRef}
              type="button"
              className={`${icon} inline-flex`}
              aria-label={searching ? 'Close search' : 'Search'}
              aria-expanded={searching}
              aria-controls="header-search"
              onClick={() => { if (searching) closeSearch(); else setSearching(true) }}
            >
              <Search size={19} strokeWidth={1.6} />
            </button>
            <Link to={user ? '/account' : '/login'} className={`${icon} hidden sm:inline-flex`} aria-label={user ? 'My account' : 'Sign in'}>
              {user?.avatar
                ? <img loading="lazy" src={user.avatar} alt="" className="h-7 w-7 rounded-full border border-ink/15 object-cover" />
                : <User size={19} strokeWidth={1.6} />}
            </Link>
            <Link to="/wishlist" className={`${icon} inline-flex`} aria-label="Wishlist">
              <Heart size={19} strokeWidth={1.6} />
              {wish.ids.length > 0 && <span className={badge}>{wish.ids.length}</span>}
            </Link>
            <button type="button" className={`${icon} inline-flex`} aria-label={`Cart, ${count} items`} onClick={() => setDrawer(true)}>
              <ShoppingBag size={19} strokeWidth={1.6} />
              {count > 0 && <span className={`${badge} ${cartPulse ? 'scale-125' : 'scale-100'}`}>{count}</span>}
            </button>
          </div>
        </div>

        {searching && (
          <div id="header-search" className="absolute inset-x-0 top-full z-50 animate-search-down border-b border-ink/10 bg-cream-50/95 shadow-[0_24px_44px_-28px_rgba(18,18,18,0.4)] backdrop-blur-md">
            <form onSubmit={submit} className="container-page py-5" role="search">
              <div className="flex items-center gap-2">
                <div className="relative min-w-0 flex-1">
                  <Search size={16} strokeWidth={1.6} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/40" />
                  <input
                    autoFocus
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); closeSearch() } }}
                    className="input bg-cream pl-10"
                    placeholder={site.searchPlaceholder ?? ''}
                    aria-label="Search products"
                  />
                </div>
                <button className="btn shrink-0 !px-5" type="submit">Search</button>
                <button type="button" className="btn-outline shrink-0 !px-3" onClick={closeSearch} aria-label="Close search">
                  <X size={18} strokeWidth={1.6} />
                </button>
              </div>
              <p className="mt-2.5 hidden text-[10px] font-semibold uppercase tracking-[0.18em] text-ink/40 sm:block">
                {site.searchHints}
                <span aria-hidden="true" className="mx-1.5 text-[#a8802f]">✦</span>
                {site.searchEscHint}
              </p>
            </form>
          </div>
        )}

        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-[-1px] h-px">
          <div
            className="h-px bg-[#a8802f] transition-[width] duration-150 ease-out motion-reduce:transition-none"
            style={{ width: `${progress}%` }}
          />
        </div>
      </header>

      <Portal>
        <div
          className={`fixed inset-0 z-[70] bg-ink/40 backdrop-blur-sm transition-opacity duration-300 motion-reduce:transition-none ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
          onClick={closeMenu}
          aria-hidden="true"
        />
        <div
          id="mobile-menu"
          ref={menuPanelRef}
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          aria-hidden={!open}
          tabIndex={-1}
          className={`fixed inset-y-0 left-0 z-[80] flex w-[88vw] max-w-[340px] flex-col border-r border-ink/10 bg-cream shadow-2xl transition-[transform,visibility] duration-300 ease-out motion-reduce:transition-none ${open ? 'visible translate-x-0' : 'invisible pointer-events-none -translate-x-full'}`}
        >
          <div className="flex h-20 items-center justify-between border-b border-ink/10 px-5">
            <span className="leading-none">
              <span className="block font-serif text-2xl font-medium tracking-[0.2em]">{settings.storeName.toUpperCase()}</span>
              <span className="mt-1 block text-[8px] font-semibold uppercase tracking-[0.34em] text-ink/40">{site.headerTagline ?? ''}</span>
            </span>
            <button
              ref={menuCloseRef}
              type="button"
              aria-label="Close menu"
              onClick={closeMenu}
              className="inline-flex h-9 w-9 items-center justify-center border border-ink/15 text-ink transition-colors duration-200 hover:border-ink hover:bg-ink hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none"
            >
              <X size={20} strokeWidth={1.6} />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto px-5 py-5" aria-label="Mobile">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-ink/40">{site.mobileExploreLabel}</p>
            <div className="mt-2 flex flex-col">
              {mobileNav.map((n, i) => (
                <Link
                  key={n.to}
                  to={n.to}
                  onClick={closeMenu}
                  style={{ transitionDelay: open ? `${110 + i * 35}ms` : '0ms' }}
                  className={`group flex items-baseline justify-between border-b border-ink/10 py-3.5 font-serif text-xl text-ink transition-[color,opacity,transform] duration-300 ease-out hover:text-ink/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:translate-x-0 motion-reduce:opacity-100 motion-reduce:transition-none ${
                    open ? 'translate-x-0 opacity-100' : '-translate-x-3 opacity-0'
                  }`}
                >
                  <span>{n.label}</span>
                  <span aria-hidden="true" className="font-serif text-[9px] font-semibold uppercase tracking-[0.2em] text-ink/30 transition-colors duration-200 group-hover:text-[#a8802f] motion-reduce:transition-none">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                </Link>
              ))}
            </div>
          </nav>
          <div className="border-t border-ink/10 px-5 py-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-ink/40">{site.mobileAtelierLabel}</p>
            <p className="mt-1.5 font-serif text-lg italic leading-snug text-ink/80">{site.atelierNote}</p>
          </div>
        </div>
      </Portal>

      <MiniCartDrawer open={drawer} onClose={closeDrawer} />
    </>
  )
}

