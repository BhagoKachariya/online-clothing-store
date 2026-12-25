import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react'
import { api, ApiError, SHOPPER_TOKEN_KEY } from '../lib/api'

export interface ShopperUser {
  id: string
  name: string
  email: string
  phone: string
  avatar?: string
}

type Result = Promise<string | null>

interface CustomerAuthCtx {
  user: ShopperUser | null
  signIn: (email: string, password: string) => Result
  signUp: (input: { name: string; email: string; phone: string; password: string }) => Result
  updateProfile: (input: { name: string; email: string; phone: string; avatar?: string }) => Result
  changePassword: (currentPassword: string, newPassword: string) => Result
  signOut: () => void
}

const Ctx = createContext<CustomerAuthCtx | null>(null)
const USER_KEY = 'aurelia.shopper.user.v2'

function readSession(): ShopperUser | null {
  try {
    // Accounts used to be kept in the browser with readable passwords. Remove them.
    localStorage.removeItem('aurelia.shoppers.v1')
    localStorage.removeItem('aurelia.shopper.session.v1')
    if (!localStorage.getItem(SHOPPER_TOKEN_KEY)) return null
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null')
  } catch {
    return null
  }
}

const message = (err: unknown) => (err instanceof Error ? err.message : 'Something went wrong. Please try again.')

export function CustomerAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ShopperUser | null>(readSession)

  const remember = useCallback((next: ShopperUser | null, token?: string) => {
    try {
      if (token) localStorage.setItem(SHOPPER_TOKEN_KEY, token)
      if (next) localStorage.setItem(USER_KEY, JSON.stringify(next))
      else { localStorage.removeItem(USER_KEY); localStorage.removeItem(SHOPPER_TOKEN_KEY) }
    } catch { /* ignore */ }
    setUser(next)
  }, [])

  // Check the saved session with the server.
  useEffect(() => {
    if (!user) return
    api.account.me().then((me) => remember(me)).catch((err) => { if (err instanceof ApiError && err.status === 401) remember(null) })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const run = useCallback(async (action: () => Promise<void>): Result => {
    try { await action(); return null } catch (err) { return message(err) }
  }, [])

  const signIn = useCallback((email: string, password: string) => run(async () => {
    const res = await api.account.login(email.trim(), password)
    remember(res.user, res.token)
  }), [run, remember])

  const signUp = useCallback((input: { name: string; email: string; phone: string; password: string }) => run(async () => {
    const res = await api.account.signup(input)
    remember(res.user, res.token)
  }), [run, remember])

  const updateProfile = useCallback((input: { name: string; email: string; phone: string; avatar?: string }) => run(async () => {
    remember(await api.account.update(input))
  }), [run, remember])

  const changePassword = useCallback((currentPassword: string, newPassword: string) => run(async () => {
    await api.account.password(currentPassword, newPassword)
  }), [run])

  const signOut = useCallback(() => remember(null), [remember])

  return <Ctx.Provider value={{ user, signIn, signUp, updateProfile, changePassword, signOut }}>{children}</Ctx.Provider>
}

export const useCustomerAuth = () => {
  const c = useContext(Ctx)
  if (!c) throw new Error('useCustomerAuth outside provider')
  return c
}
