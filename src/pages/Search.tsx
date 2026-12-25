import { KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { X } from 'lucide-react'
import ProductListing from '../components/ProductListing'
import { useProducts } from '../context/ProductsAdminContext'
import { useSite } from '../hooks/useHome'

export default function Search() {
  const [params, setParams] = useSearchParams()
  const urlQ = params.get('q') ?? ''
  const [value, setValue] = useState(urlQ)
  const products = useProducts()
  const site = useSite()
  const inputRef = useRef<HTMLInputElement>(null)

  const commit = useCallback((next: string) => {
    setParams((prev) => {
      const np = new URLSearchParams(prev)
      const term = next.trim()
      if (term) np.set('q', term)
      else np.delete('q')
      return np
    }, { replace: true })
  }, [setParams])

  // Keep the input in sync when the URL changes from outside (header search, back/forward).
  useEffect(() => { setValue(urlQ) }, [urlQ])

  // Debounce typing into the URL and replace history so Back doesn't step through keystrokes.
  useEffect(() => {
    if (value.trim() === urlQ) return
    const t = window.setTimeout(() => commit(value), 250)
    return () => window.clearTimeout(t)
  }, [value, urlQ, commit])

  const q = urlQ.trim().toLowerCase()
  const results = useMemo(
    () => (q ? products.filter((p) => [p.name, p.category, p.collection, p.description].join(' ').toLowerCase().includes(q)) : products),
    [products, q],
  )

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); commit(value) }
    if (e.key === 'Escape' && value) { e.preventDefault(); setValue(''); commit('') }
  }

  const clear = () => { setValue(''); commit(''); inputRef.current?.focus() }

  return (
    <div className="container-page py-12">
      <h1 className="text-4xl">Search</h1>
      <div className="relative my-6 max-w-xl">
        <input
          ref={inputRef}
          type="text"
          className="input pr-11"
          aria-label="Search products"
          placeholder={site.searchPlaceholder ?? ''}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          autoComplete="off"
        />
        {value && (
          <button
            type="button"
            onClick={clear}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-2 text-ink/50 transition hover:bg-ink/5 hover:text-ink focus-visible:outline focus-visible:outline-2 motion-reduce:transition-none"
          >
            <X size={16} />
          </button>
        )}
      </div>
      <p className="mb-4 text-sm text-ink/60" role="status" aria-live="polite">
        {q ? `${results.length} result${results.length === 1 ? '' : 's'} for “${urlQ.trim()}”` : 'Showing all products'}
      </p>
      <ProductListing products={results} empty={site.searchEmpty} />
    </div>
  )
}
