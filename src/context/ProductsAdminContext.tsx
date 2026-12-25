import { ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import { Product, Collection } from '../types'
import { api } from '../lib/api'

export function ProductsAdminProvider({ children }: { children: ReactNode }) {
  return <>{children}</>
}

export function useProductsAdmin() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    try {
      const data = await api.products.list({ status: 'active' })
      setProducts(Array.isArray(data) ? data : [])
    } catch {
      setProducts([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchProducts() }, [fetchProducts])

  const addProduct = useCallback(async (p: Omit<Product, 'id'>) => {
    const created = await api.products.create(p)
    setProducts((cur) => [...cur, created])
    return created
  }, [])

  const editProduct = useCallback(async (id: string, p: Partial<Omit<Product, 'id'>>) => {
    const updated = await api.products.update(id, p)
    setProducts((cur) => cur.map((x) => (x.id === id ? updated : x)))
    return updated
  }, [])

  const deleteProduct = useCallback(async (id: string) => {
    await api.products.remove(id)
    setProducts((cur) => cur.filter((x) => x.id !== id))
  }, [])

  return { products, loading, addProduct, editProduct, deleteProduct }
}

export function useProductsState(): { products: Product[]; loading: boolean; failed: boolean } {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    api.products.list({ status: 'active' }).then((data) => {
      if (!active) return
      setProducts(Array.isArray(data) ? data : [])
      setLoading(false)
    }).catch(() => {
      if (!active) return
      setProducts([])
      setFailed(true)
      setLoading(false)
    })
    return () => { active = false }
  }, [])

  return { products, loading, failed }
}

export function useProducts(): Product[] {
  return useProductsState().products
}

export function useCollections(): Collection[] {
  const [collections, setCollections] = useState<Collection[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.collections.list().then((data) => {
      setCollections(Array.isArray(data) ? data : [])
      setLoading(false)
    }).catch(() => { setCollections([]); setLoading(false) })
  }, [])

  return collections
}
