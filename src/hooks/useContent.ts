import { useEffect, useState } from 'react'
import { api, onDataChange } from '../lib/api'
import { useHomeText } from './useHome'

let request: Promise<Record<string, any[]>> | null = null
onDataChange(() => { request = null })

/** @deprecated Prefer the section hooks in useHome.ts. */
export function useContent(key: string): any[] {
  const [items, setItems] = useState<any[]>([])
  useEffect(() => {
    request ??= api.home.content().catch((e) => { request = null; throw e })
    request!.then((d) => setItems(Array.isArray(d?.[key]) ? d[key] : [])).catch(() => setItems([]))
  }, [key])
  return items
}

/** Page wording from the section-wise /home/text API. Returns '' until it has loaded. */
export function useText() {
  const text = useHomeText()
  return (key: string) => text[key] ?? ''
}
