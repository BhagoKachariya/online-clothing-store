import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useCustomerAuth } from './CustomerAuthContext'

interface WishCtx { ids: string[]; toggle: (id: string) => void; has: (id: string) => boolean }
const Ctx = createContext<WishCtx | null>(null)
const KEY = 'aurelia-wishlist'

function unique(ids: string[]) { return [...new Set(ids)] }

function readLocal(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]')
    if (!Array.isArray(raw)) return []
    return unique(raw.filter((id): id is string => typeof id === 'string'))
  } catch {
    return []
  }
}

function writeLocal(ids: string[]) {
  try { localStorage.setItem(KEY, JSON.stringify(ids)) } catch { /* ignore */ }
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user } = useCustomerAuth()
  const navigate = useNavigate()
  const [ids, setIds] = useState<string[]>(readLocal)
  const idsRef = useRef(ids)

  const commit = useCallback((next: string[]) => {
    const merged = unique(next)
    idsRef.current = merged
    setIds(merged)
    writeLocal(merged)
  }, [])

  // Load the active product catalog together with the signed-in customer's
  // server wishlist, merge with local storage, and prune any ids that are not
  // active products. This makes ids.length match what the wishlist page shows.
  useEffect(() => {
    let active = true
    const load = async () => {
      const [products, remote] = await Promise.all([
        api.products.list({ status: 'active' }).catch(() => null),
        user?.email ? api.wishlist.list().catch(() => null) : null,
      ])
      if (!active) return
      const valid = products ? new Set((Array.isArray(products) ? products : []).map((p: any) => String(p.id))) : null
      const remoteIds = (Array.isArray(remote) ? remote : [])
        .map((item: any) => (typeof item === 'string' ? item : item?.id ?? item?.productId))
        .filter((id: unknown): id is string => typeof id === 'string')
      const merged = unique([...remoteIds, ...idsRef.current])
      commit(valid ? merged.filter((id) => valid.has(id)) : merged)
    }
    load()
    return () => { active = false }
  }, [user?.email, commit])

  const toggle = useCallback((id: string) => {
    if (!user?.email) { navigate('/login'); return }
    const current = idsRef.current
    const isSaved = current.includes(id)
    const next = isSaved ? current.filter((x) => x !== id) : [...current, id]
    commit(next)
    if (user?.email) {
      const sync = isSaved ? api.wishlist.remove(id) : api.wishlist.add(id)
      sync.catch(() => { /* keep the local change if the request fails */ })
    }
  }, [user?.email, commit, navigate])

  const value = useMemo(() => ({ ids, toggle, has: (id: string) => ids.includes(id) }), [ids, toggle])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
export const useWishlist = () => { const c = useContext(Ctx); if (!c) throw new Error('useWishlist outside provider'); return c }