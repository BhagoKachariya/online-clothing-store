import { ChangeEvent, FormEvent, useMemo, useRef, useState, type ElementType, type ReactNode } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import {
  AlertCircle, ArrowRight, Camera, Check, ChevronRight, Heart, LifeBuoy, LogOut, Mail,
  MapPin, Package, Pencil, Phone, Receipt, RefreshCw, RotateCcw, Ruler, ShoppingBag,
  Trash2, Truck, UserRound, Wallet,
} from 'lucide-react'
import { useCustomerAuth } from '../context/CustomerAuthContext'
import { useWishlist } from '../context/WishlistContext'
import { useMyOrders } from '../hooks/useStore'
import ChangePassword from '../components/ChangePassword'
import { useTable } from '../hooks/useTable'
import { ORDER_STATUS_LABEL } from '../lib/db'
import { formatDate, money } from '../lib/format'
import { Badge, Modal, orderStatusTone, paymentTone, useToast } from '../components/Admin/ui'
import Visual from '../components/Visual'
import type { Order } from '../types'

type FilterKey = 'all' | 'active' | 'delivered' | 'closed'

const ACTIVE_STATUSES = new Set(['pending', 'paid', 'packed', 'shipped'])

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'U'
  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('') || 'U'
}

function Avatar({ name, avatar, size = 'md' }: { name: string; avatar?: string; size?: 'sm' | 'md' | 'lg' }) {
  const base = 'shrink-0 rounded-full border border-ink/15 bg-cream font-serif tracking-wide text-ink'
  const sizes = {
    sm: 'h-10 w-10 text-base',
    md: 'h-16 w-16 text-xl sm:h-20 sm:w-20 sm:text-2xl',
    lg: 'h-20 w-20 text-2xl sm:h-24 sm:w-24 sm:text-3xl',
  }[size]
  if (avatar) {
    return <img loading="lazy" src={avatar} alt={`${name}'s profile photo`} className={`${base} ${sizes} object-cover`} />
  }
  return <span aria-hidden="true" className={`${base} ${sizes} flex items-center justify-center bg-cream`}>{initialsOf(name)}</span>
}

function fileToAvatar(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) { reject(new Error('Please choose an image file (JPG, PNG or WebP).')); return }
    if (file.size > 5 * 1024 * 1024) { reject(new Error('Image must be smaller than 5 MB.')); return }
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read that image. Please try another file.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Could not load that image. Please try another file.'))
      img.onload = () => {
        const size = 256
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        if (!ctx) { reject(new Error('Could not process that image.')); return }
        const side = Math.min(img.width, img.height)
        const sx = (img.width - side) / 2
        const sy = (img.height - side) / 2
        ctx.fillStyle = '#f6f4f0'
        ctx.fillRect(0, 0, size, size)
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size)
        resolve(canvas.toDataURL('image/jpeg', 0.86))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

function matchesFilter(o: Order, filter: FilterKey) {
  if (filter === 'all') return true
  if (filter === 'active') return ACTIVE_STATUSES.has(o.status)
  if (filter === 'delivered') return o.status === 'delivered'
  return o.status === 'cancelled' || o.status === 'refunded'
}

function paymentLabel(status: string) {
  if (status === 'paid') return 'Paid'
  if (status === 'refunded') return 'Refunded'
  return 'Payment pending'
}

interface ProfileDraft {
  name: string
  email: string
  phone: string
  avatar?: string
}

function StatCard({ label, value, hint, icon: Icon, loading }: { label: string; value: string; hint: string; icon: ElementType; loading?: boolean }) {
  return (
    <div className="group rounded-2xl border border-ink/10 bg-cream p-4 transition-colors duration-300 hover:border-ink/20 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/45">{label}</dt>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ink/10 bg-cream-50 text-ink/60 transition-colors group-hover:bg-ink group-hover:text-white">
          <Icon size={16} aria-hidden="true" />
        </span>
      </div>
      <dd className="mt-3 font-serif text-3xl leading-none">{loading ? '—' : value}</dd>
      <p className="mt-1.5 text-xs text-ink/45">{loading ? 'Loading…' : hint}</p>
    </div>
  )
}

function EmptyState({ title, text, icon: Icon, action }: { title: string; text: string; icon: ElementType; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-ink/15 px-6 py-12 text-center">
      <span aria-hidden="true" className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-ink/[0.04] text-ink/45">
        <Icon size={26} />
      </span>
      <h3 className="mt-4 font-serif text-2xl">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink/55">{text}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export default function Account() {
  const { user, signOut, updateProfile } = useCustomerAuth()
  const settings = useTable('settings')
  const wishlist = useWishlist()
  const navigate = useNavigate()
  const { toast } = useToast()
  const { orders, loading, error, reload } = useMyOrders(user?.id)

  const [filter, setFilter] = useState<FilterKey>('all')
  const [editOpen, setEditOpen] = useState(false)
  const [draft, setDraft] = useState<ProfileDraft>({ name: '', email: '', phone: '' })
  const [draftErrors, setDraftErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [avatarBusy, setAvatarBusy] = useState(false)
  const avatarInputRef = useRef<HTMLInputElement>(null)

  const mine = useMemo(() => {
    if (!user) return []
    return [...orders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }, [orders, user])

  const walletTransactions = useMemo(() => mine
    .filter((o) => o.status === 'refunded')
    .map((o) => ({
      id: o.id,
      orderId: o.id,
      label: `Refund credit · Order ${o.number}`,
      date: o.updatedAt || o.createdAt,
      amount: Number(o.total) || 0,
    }))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [mine])

  if (!user) return <Navigate to="/login" replace state={{ from: '/account' }} />

  const firstName = user.name.trim().split(/\s+/)[0] || 'there'
  const activeCount = mine.filter((o) => matchesFilter(o, 'active')).length
  const deliveredCount = mine.filter((o) => matchesFilter(o, 'delivered')).length
  const closedCount = mine.filter((o) => matchesFilter(o, 'closed')).length
  const totalSpent = mine
    .filter((o) => o.status !== 'cancelled' && o.status !== 'refunded')
    .reduce((sum, o) => sum + (Number(o.total) || 0), 0)
  const walletBalance = walletTransactions.reduce((sum, t) => sum + t.amount, 0)
  const latestAddress = mine[0]?.address

  const filters: { key: FilterKey; label: string; count: number }[] = [
    { key: 'all', label: 'All orders', count: mine.length },
    { key: 'active', label: 'In progress', count: activeCount },
    { key: 'delivered', label: 'Delivered', count: deliveredCount },
    { key: 'closed', label: 'Cancelled', count: closedCount },
  ]
  const visible = mine.filter((o) => matchesFilter(o, filter))

  const openEdit = () => {
    setDraft({ name: user.name, email: user.email, phone: user.phone, avatar: user.avatar })
    setDraftErrors({})
    setEditOpen(true)
  }

  const closeEdit = () => {
    if (saving) return
    setEditOpen(false)
    setDraftErrors({})
  }

  const onAvatarFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setAvatarBusy(true)
    setDraftErrors((prev) => ({ ...prev, avatar: '' }))
    try {
      const avatar = await fileToAvatar(file)
      setDraft((d) => ({ ...d, avatar }))
    } catch (err) {
      setDraftErrors((prev) => ({ ...prev, avatar: err instanceof Error ? err.message : 'Could not process that image.' }))
    } finally {
      setAvatarBusy(false)
      if (avatarInputRef.current) avatarInputRef.current.value = ''
    }
  }

  const removeAvatar = () => {
    setDraft((d) => ({ ...d, avatar: undefined }))
    setDraftErrors((prev) => ({ ...prev, avatar: '' }))
  }

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault()
    const er: Record<string, string> = {}
    if (draft.name.trim().length < 2) er.name = 'Enter your full name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(draft.email.trim())) er.email = 'Enter a valid email address.'
    if (draft.phone.trim() && !/^[0-9+\-\s]{10,15}$/.test(draft.phone.trim())) er.phone = 'Enter a valid phone number.'
    setDraftErrors(er)
    if (Object.keys(er).length) return

    setSaving(true)
    const err = await updateProfile({ name: draft.name, email: draft.email, phone: draft.phone, avatar: draft.avatar })
    setSaving(false)
    if (err) { setDraftErrors({ general: err }); return }
    setEditOpen(false)
    toast('Profile updated.')
  }

  const handleSignOut = () => {
    signOut()
    navigate('/')
  }

  const quickLinks = [
    { to: '/wishlist', label: 'My wishlist', meta: `${wishlist.ids.length} saved`, Icon: Heart },
    { to: '/cart', label: 'Your cart', Icon: ShoppingBag },
    { to: '/contact', label: 'Contact support', Icon: LifeBuoy },
    { to: '/contact#size-guide', label: 'Size guide', Icon: Ruler },
  ]

  return (
    <div>
      <section className="border-b border-ink/10 bg-cream-50">
        <div className="container-page max-w-6xl py-10 sm:py-14">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="flex items-center gap-4 sm:gap-5">
              <Avatar name={user.name} avatar={user.avatar} size="lg" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink/45">My account</p>
                <h1 className="mt-1 font-serif text-3xl leading-tight sm:text-4xl">Hello, {firstName}</h1>
                <p className="mt-1.5 max-w-xl text-sm text-ink/55">Manage your details, track orders and check your wallet.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 rounded-md border border-ink/20 bg-cream px-4 py-2 text-sm transition hover:bg-ink hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none"
            >
              <LogOut size={15} aria-hidden="true" /> Sign out
            </button>
          </div>

          <dl className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Orders placed" value={String(mine.length)} hint="Across all time" icon={Package} loading={loading} />
            <StatCard label="In progress" value={String(activeCount)} hint="Awaiting delivery" icon={Truck} loading={loading} />
            <StatCard label="Wallet balance" value={money(walletBalance)} hint="Store credit available" icon={Wallet} loading={loading} />
            <StatCard label="Total spent" value={money(totalSpent)} hint="Completed purchases" icon={Receipt} loading={loading} />
          </dl>
        </div>
      </section>

      <div className="container-page max-w-6xl py-8 sm:py-10">
        <div className="grid items-start gap-6 lg:grid-cols-12">
          <aside className="space-y-6 lg:col-span-4">
            <section className="rounded-2xl border border-ink/10 bg-cream p-5 sm:p-6" aria-labelledby="profile-heading">
              <div className="flex items-start gap-4">
                <Avatar name={user.name} avatar={user.avatar} size="md" />
                <div className="min-w-0 flex-1">
                  <h2 id="profile-heading" className="text-sm font-semibold uppercase tracking-wider text-ink/55">Profile</h2>
                  <p className="mt-1.5 truncate font-serif text-xl">{user.name}</p>
                  <p className="truncate text-xs text-ink/50">{user.email}</p>
                </div>
              </div>

              <dl className="mt-5 space-y-4 border-t border-ink/10 pt-5 text-sm">
                <div className="flex items-start gap-3">
                  <UserRound size={15} className="mt-0.5 shrink-0 text-ink/35" aria-hidden="true" />
                  <div className="min-w-0">
                    <dt className="text-xs text-ink/45">Full name</dt>
                    <dd className="mt-0.5 font-medium">{user.name}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail size={15} className="mt-0.5 shrink-0 text-ink/35" aria-hidden="true" />
                  <div className="min-w-0">
                    <dt className="text-xs text-ink/45">Email address</dt>
                    <dd className="mt-0.5 break-all font-medium">{user.email}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone size={15} className="mt-0.5 shrink-0 text-ink/35" aria-hidden="true" />
                  <div className="min-w-0">
                    <dt className="text-xs text-ink/45">Phone number</dt>
                    <dd className="mt-0.5 font-medium">
                      {user.phone || <span className="font-normal text-ink/40">Not added yet</span>}
                    </dd>
                  </div>
                </div>
              </dl>

              <button type="button" onClick={openEdit} className="btn-outline mt-5 inline-flex w-full items-center justify-center gap-2 !py-2.5 text-xs">
                <Pencil size={14} aria-hidden="true" /> Edit profile
              </button>

              {latestAddress && (
                <div className="mt-5 border-t border-ink/10 pt-4">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink/45">
                    <MapPin size={13} aria-hidden="true" /> Latest shipping address
                  </p>
                  <address className="mt-2 text-xs not-italic leading-relaxed text-ink/65">
                    {latestAddress.fullName}<br />
                    {latestAddress.line1}{latestAddress.line2 ? `, ${latestAddress.line2}` : ''}<br />
                    {latestAddress.city}, {latestAddress.state} {latestAddress.pincode}<br />
                    {latestAddress.phone}
                  </address>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-ink/10 bg-cream p-3 sm:p-4" aria-labelledby="quick-links-heading">
              <h2 id="quick-links-heading" className="px-2 pb-2 pt-1 text-sm font-semibold uppercase tracking-wider text-ink/55">Quick links</h2>
              <ul>
                {quickLinks.map(({ to, label, meta, Icon }) => (
                  <li key={to}>
                    <Link
                      to={to}
                      className="flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 text-sm transition hover:bg-ink/[0.04] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none"
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon size={15} className="text-ink/45" aria-hidden="true" />
                        {label}
                      </span>
                      <span className="flex items-center gap-1.5 text-xs text-ink/45">
                        {meta}
                        <ChevronRight size={14} aria-hidden="true" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            {(settings.supportEmail || settings.supportPhone) && (
              <section className="rounded-2xl border border-ink/10 bg-cream-50 p-5" aria-labelledby="help-heading">
                <h2 id="help-heading" className="flex items-center gap-2 font-serif text-xl">
                  <LifeBuoy size={18} aria-hidden="true" /> Customer support
                </h2>
                <p className="mt-1 text-sm text-ink/55">Our team can help with sizing, orders or returns.</p>
                <div className="mt-3 space-y-2 text-sm">
                  {settings.supportEmail && (
                    <a href={`mailto:${settings.supportEmail}`} className="flex items-center gap-2 hover:underline">
                      <Mail size={14} className="text-ink/45" aria-hidden="true" /> {settings.supportEmail}
                    </a>
                  )}
                  {settings.supportPhone && (
                    <a href={`tel:${settings.supportPhone.replace(/\s+/g, '')}`} className="flex items-center gap-2 hover:underline">
                      <Phone size={14} className="text-ink/45" aria-hidden="true" /> {settings.supportPhone}
                    </a>
                  )}
                </div>
                <Link to="/contact" className="mt-4 inline-flex items-center gap-1 text-xs font-medium underline-offset-4 hover:underline">
                  Contact support <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </section>
            )}
          </aside>

          <main className="space-y-6 lg:col-span-8">
            <section className="rounded-2xl border border-ink/10 bg-cream p-5 sm:p-6" aria-labelledby="orders-heading">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 id="orders-heading" className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-ink/55">
                  <Package size={15} aria-hidden="true" /> My orders
                </h2>
                {!loading && mine.length > 0 && (
                  <button
                    type="button"
                    onClick={reload}
                    className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-ink/55 transition hover:bg-ink/5 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none"
                  >
                    <RotateCcw size={12} aria-hidden="true" /> Refresh
                  </button>
                )}
              </div>

              {!loading && mine.length > 0 && (
                <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Filter orders">
                  {filters.map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      aria-pressed={filter === f.key}
                      onClick={() => setFilter(f.key)}
                      className={`rounded-full border px-3 py-1.5 text-xs transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none ${
                        filter === f.key ? 'border-ink bg-ink text-white' : 'border-ink/20 text-ink/65 hover:border-ink hover:text-ink'
                      }`}
                    >
                      {f.label} <span className={filter === f.key ? 'text-white/70' : 'text-ink/40'}>({f.count})</span>
                    </button>
                  ))}
                </div>
              )}

              {loading ? (
                <div aria-busy="true" aria-live="polite" className="space-y-4">
                  <span className="sr-only">Loading your orders…</span>
                  {[0, 1].map((i) => (
                    <div key={i} className="animate-pulse rounded-2xl border border-ink/10 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="h-4 w-24 rounded bg-ink/10" />
                        <div className="h-5 w-20 rounded bg-ink/10" />
                      </div>
                      <div className="mt-4 flex items-center gap-3">
                        <div className="h-14 w-12 rounded bg-ink/10" />
                        <div className="flex-1 space-y-2">
                          <div className="h-3.5 w-1/2 rounded bg-ink/10" />
                          <div className="h-3 w-1/3 rounded bg-ink/10" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : error ? (
                <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-5 py-8 text-center">
                  <AlertCircle size={24} className="mx-auto text-red-700" aria-hidden="true" />
                  <p className="mt-2 font-medium text-red-900">We couldn't load your orders</p>
                  <p className="mt-1 text-sm text-red-800/80">{error}</p>
                  <button type="button" onClick={reload} className="btn mt-5 inline-flex items-center gap-1.5">
                    <RotateCcw size={14} aria-hidden="true" /> Try again
                  </button>
                </div>
              ) : visible.length === 0 ? (
                <EmptyState
                  title={filter === 'all' ? 'No orders yet' : 'No orders in this view'}
                  text={filter === 'all'
                    ? "You haven't placed any orders with this email yet. When you do, they'll appear here with live status updates."
                    : 'Try another filter to see the rest of your order history.'}
                  icon={Package}
                  action={filter === 'all' ? <Link to="/collections" className="btn">Start shopping</Link> : <button type="button" onClick={() => setFilter('all')} className="btn-outline">View all orders</button>}
                />
              ) : (
                <div className="space-y-4">
                  {visible.map((o) => {
                    const items = o.items ?? []
                    const units = items.reduce((n, it) => n + it.qty, 0)
                    return (
                      <article key={o.id} className="overflow-hidden rounded-2xl border border-ink/10">
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-ink/10 px-4 py-3.5 sm:px-5">
                          <div>
                            <h3 className="text-sm font-semibold">{o.number}</h3>
                            <p className="mt-0.5 text-xs text-ink/50">Placed {formatDate(o.createdAt)}</p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone={orderStatusTone(o.status)}>{ORDER_STATUS_LABEL[o.status]}</Badge>
                            <Badge tone={paymentTone(o.paymentStatus)}>{paymentLabel(o.paymentStatus)}</Badge>
                          </div>
                        </div>

                        <ul className="divide-y divide-ink/5 px-4 sm:px-5">
                          {items.map((it, idx) => (
                            <li key={`${o.id}-${idx}`} className="flex items-center gap-3 py-3">
                              <div className="h-16 w-14 shrink-0 overflow-hidden rounded border border-ink/10 bg-cream-200">
                                <Visual id={it.image} className="h-full w-full object-cover" iconSize={20} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium">{it.name}</p>
                                <p className="mt-0.5 text-xs text-ink/55">
                                  {[it.colour, it.size].filter(Boolean).join(' · ')}
                                  {(it.colour || it.size) ? ' · ' : ''}Qty {it.qty}
                                </p>
                              </div>
                              <p className="shrink-0 text-sm font-medium">{money(it.unitPrice * it.qty)}</p>
                            </li>
                          ))}
                        </ul>

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 bg-cream-50 px-4 py-3 sm:px-5">
                          <p className="text-sm">
                            <span className="text-ink/55">{units} item{units === 1 ? '' : 's'} · Total </span>
                            <span className="font-semibold">{money(o.total)}</span>
                          </p>
                          <Link
                            to={`/order/${o.id}`}
                            className="inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                            aria-label={`View details for order ${o.number}`}
                          >
                            View order details <ChevronRight size={15} aria-hidden="true" />
                          </Link>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-ink/10 bg-cream p-5 sm:p-6" aria-labelledby="wallet-heading">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 id="wallet-heading" className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-ink/55">
                    <Wallet size={15} aria-hidden="true" /> Wallet
                  </h2>
                  <p className="mt-3 text-xs text-ink/45">Available store credit</p>
                  <p className="mt-0.5 font-serif text-3xl">{loading ? '—' : money(walletBalance)}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-cream-50 px-3 py-1.5 text-[11px] font-medium uppercase tracking-wider text-ink/55">
                  <Wallet size={12} aria-hidden="true" /> Store credit
                </span>
              </div>

              <div className="mt-5 border-t border-ink/10 pt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-ink/45">Transaction history</h3>
                {loading ? (
                  <div aria-busy="true" className="mt-3 space-y-3">
                    {[0, 1].map((i) => (
                      <div key={i} className="flex animate-pulse items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-ink/10" />
                          <div className="space-y-1.5">
                            <div className="h-3.5 w-40 rounded bg-ink/10" />
                            <div className="h-3 w-20 rounded bg-ink/10" />
                          </div>
                        </div>
                        <div className="h-4 w-16 rounded bg-ink/10" />
                      </div>
                    ))}
                  </div>
                ) : walletTransactions.length === 0 ? (
                  <EmptyState
                    title="Your wallet is empty"
                    text="Refund credits for returned or cancelled orders will appear here automatically."
                    icon={Wallet}
                  />
                ) : (
                  <ul className="mt-2 divide-y divide-ink/5">
                    {walletTransactions.map((t) => (
                      <li key={t.id} className="flex items-center justify-between gap-3 py-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cream-200 text-ink/70">
                            <RotateCcw size={15} />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{t.label}</p>
                            <p className="text-xs text-ink/50">Credited {formatDate(t.date)}</p>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-sm font-semibold text-ink">+{money(t.amount)}</p>
                          <Link to={`/order/${t.orderId}`} className="text-xs text-ink/50 underline hover:text-ink">View order</Link>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </main>
        </div>
      </div>

      <div className="container-page max-w-6xl pb-12">
        <ChangePassword />
      </div>

      <Modal
        open={editOpen}
        onClose={closeEdit}
        title="Edit profile"
        describedBy="edit-profile-note"
        footer={(
          <>
            <button type="button" onClick={closeEdit} disabled={saving} className="btn-outline inline-flex items-center gap-1.5 !px-4 !py-2 text-xs">
              Cancel
            </button>
            <button type="submit" form="edit-profile-form" disabled={saving || avatarBusy} className="btn inline-flex items-center gap-1.5 !px-4 !py-2 text-xs">
              <Check size={14} aria-hidden="true" /> {saving ? 'Saving…' : 'Save changes'}
            </button>
          </>
        )}
      >
        <form id="edit-profile-form" onSubmit={saveProfile} noValidate className="space-y-5">
          <p id="edit-profile-note" className="text-xs text-ink/50">
            Update how your name, photo and contact details appear on your account.
          </p>

          <div className="flex flex-wrap items-center gap-4 rounded-lg border border-ink/10 bg-cream-50 p-4">
            <Avatar name={draft.name || user.name} avatar={draft.avatar} size="md" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">Profile photo</p>
              <p className="mt-0.5 text-xs text-ink/50">JPG, PNG or WebP up to 5 MB. Cropped to a square.</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  aria-label="Upload profile photo"
                  onChange={onAvatarFile}
                  disabled={avatarBusy}
                />
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  disabled={avatarBusy}
                  className="btn-outline inline-flex items-center gap-1.5 !px-3 !py-1.5 text-xs"
                >
                  <Camera size={13} aria-hidden="true" /> {avatarBusy ? 'Processing…' : draft.avatar ? 'Change photo' : 'Upload photo'}
                </button>
                {draft.avatar && (
                  <button
                    type="button"
                    onClick={removeAvatar}
                    disabled={avatarBusy}
                    className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs text-ink/60 transition hover:bg-ink/5 hover:text-sale focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50 motion-reduce:transition-none"
                  >
                    <Trash2 size={13} aria-hidden="true" /> Remove
                  </button>
                )}
              </div>
              {draftErrors.avatar && <p role="alert" className="mt-2 text-xs text-sale">{draftErrors.avatar}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="acc-name" className="mb-1 block text-sm">Full name</label>
            <input
              id="acc-name"
              className={`input ${draftErrors.name ? '!border-sale' : ''}`}
              value={draft.name}
              onChange={(e) => { setDraft((d) => ({ ...d, name: e.target.value })); setDraftErrors((er) => ({ ...er, name: '', general: '' })) }}
              autoComplete="name"
              aria-invalid={!!draftErrors.name}
              aria-describedby={draftErrors.name ? 'acc-name-error' : undefined}
            />
            {draftErrors.name && <p id="acc-name-error" role="alert" className="mt-1 text-xs text-sale">{draftErrors.name}</p>}
          </div>

          <div>
            <label htmlFor="acc-email" className="mb-1 block text-sm">Email address</label>
            <input
              id="acc-email"
              type="email"
              className={`input ${draftErrors.email ? '!border-sale' : ''}`}
              value={draft.email}
              onChange={(e) => { setDraft((d) => ({ ...d, email: e.target.value })); setDraftErrors((er) => ({ ...er, email: '', general: '' })) }}
              autoComplete="email"
              aria-invalid={!!draftErrors.email}
              aria-describedby={draftErrors.email ? 'acc-email-error' : 'acc-email-hint'}
            />
            {draftErrors.email
              ? <p id="acc-email-error" role="alert" className="mt-1 text-xs text-sale">{draftErrors.email}</p>
              : <p id="acc-email-hint" className="mt-1 text-xs text-ink/45">Use this email to sign in.</p>}
          </div>

          <div>
            <label htmlFor="acc-phone" className="mb-1 block text-sm">Phone number <span className="text-ink/40">(optional)</span></label>
            <input
              id="acc-phone"
              type="tel"
              className={`input ${draftErrors.phone ? '!border-sale' : ''}`}
              value={draft.phone}
              onChange={(e) => { setDraft((d) => ({ ...d, phone: e.target.value })); setDraftErrors((er) => ({ ...er, phone: '', general: '' })) }}
              placeholder="e.g. 98765 43210"
              autoComplete="tel"
              aria-invalid={!!draftErrors.phone}
              aria-describedby={draftErrors.phone ? 'acc-phone-error' : undefined}
            />
            {draftErrors.phone && <p id="acc-phone-error" role="alert" className="mt-1 text-xs text-sale">{draftErrors.phone}</p>}
          </div>

          {draftErrors.general && (
            <p role="alert" className="flex items-start gap-1.5 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              <AlertCircle size={14} className="mt-0.5 shrink-0" aria-hidden="true" /> {draftErrors.general}
            </p>
          )}
        </form>
      </Modal>
    </div>
  )
}
