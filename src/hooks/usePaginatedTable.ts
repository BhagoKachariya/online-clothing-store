import { useCallback, useEffect, useRef, useState } from 'react'
import { onDataChange } from '../lib/api'

export interface PaginatedData {
  items: any[]
  total: number
  page: number
  pages: number
}

export function usePaginatedTable(
  fetchPage: (page: number) => Promise<PaginatedData>,
  limit = 10
) {
  const [page, setPage] = useState(1)
  const [data, setData] = useState<PaginatedData>({ items: [], total: 0, page: 1, pages: 1 })

  const fetchRef = useRef(fetchPage)
  fetchRef.current = fetchPage

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const d = await fetchRef.current(page)
      if (!cancelled) setData(d)
    })()
    return () => { cancelled = true }
  }, [page, fetchPage])

  // Reload when any mutation happens (move, visible toggle, etc.)
  useEffect(() => {
    const off = onDataChange(() => {
      fetchRef.current(page).then((d) => setData(d)).catch(() => {})
    })
    return off
  }, [page])

  const goTo = useCallback((p: number) => {
    setPage(Math.max(1, Math.min(data.pages, p)))
  }, [data.pages])

  return { ...data, page, setPage: goTo, limit }
}
