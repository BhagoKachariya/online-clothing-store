import { useCallback, useEffect, useRef, useState } from 'react'

export interface PaginatedData {
  items: any[]
  total: number
  page: number
  pages: number
}

/**
 * Server-side pagination hook. `fetchPage` should call the API with the given
 * page number (plus any filters the page captures) and return
 * { items, total, page, pages } from the backend.
 */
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

  const goTo = useCallback((p: number) => {
    setPage(Math.max(1, Math.min(data.pages, p)))
  }, [data.pages])

  return { ...data, page, setPage: goTo, limit }
}
