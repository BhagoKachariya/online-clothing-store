import { createContext, useContext, useState, useCallback, ReactNode } from 'react'
import { api } from '../lib/api'
import type { AdminRole } from '../types'

interface AdminUser { id: string; email: string; name: string; role: AdminRole }
interface AuthCtx {
  user: AdminUser | null
  login: (email: string, password: string) => Promise<boolean>
  loginError: (email: string, password: string) => Promise<string | null>
  logout: () => void
  isAuthenticated: () => boolean
}
const Ctx = createContext<AuthCtx | null>(null)

const STORAGE_KEY = 'aurelia.token'
const STORAGE_USER = 'aurelia.admin.user'

function readStoredUser(): AdminUser | null {
  try {
    const raw = localStorage.getItem(STORAGE_USER)
    if (!raw) return null
    return JSON.parse(raw) as AdminUser
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(readStoredUser)

  const loginError = useCallback(async (email: string, password: string): Promise<string | null> => {
    try {
      const res = await api.auth.login(email, password)
      const next: AdminUser = { id: res.user.id, email: res.user.email, name: res.user.name, role: res.user.role }
      setUser(next)
      try { localStorage.setItem(STORAGE_KEY, res.token) } catch { /* ignore */ }
      try { localStorage.setItem(STORAGE_USER, JSON.stringify(next)) } catch { /* ignore */ }
      return null
    } catch (err: any) {
      return err.message || 'Invalid email or password.'
    }
  }, [])

  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    const err = await loginError(email, password)
    return err === null
  }, [loginError])

  const logout = useCallback(() => {
    setUser(null)
    try { localStorage.removeItem(STORAGE_KEY) } catch { /* ignore */ }
    try { localStorage.removeItem(STORAGE_USER) } catch { /* ignore */ }
  }, [])

  const isAuthenticated = useCallback(() => user != null, [user])

  return <Ctx.Provider value={{ user, login, loginError, logout, isAuthenticated }}>{children}</Ctx.Provider>
}
export const useAuth = () => { const c = useContext(Ctx); if (!c) throw new Error('useAuth outside provider'); return c }
