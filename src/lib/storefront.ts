import type { StoreSettings } from '../types'
import { money } from './format'

/** Template variables shared by shipping / returns / product policy copy. */
export function policyVars(
  settings: Partial<StoreSettings> | undefined,
  extra: Record<string, string | number | undefined> = {},
): Record<string, string | number | undefined> {
  return {
    currency: settings?.currency ?? '',
    freeShipping: money(Number(settings?.freeShippingThreshold ?? 0)),
    shippingFee: money(Number(settings?.shippingFee ?? 0)),
    taxRate: `${settings?.taxRate ?? 0}%`,
    ...extra,
  }
}

/** Replaces {token} placeholders in admin-managed copy. Unknown tokens stay as-is. */
export function fillTemplate(
  template: string | undefined,
  vars: Record<string, string | number | undefined>,
): string {
  if (!template) return ''
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = vars[key]
    return value === undefined || value === null ? match : String(value)
  })
}

/** Look up a product colour swatch hex from admin-managed swatches, with a stable fallback. */
export function swatchColor(swatches: Record<string, string> | undefined, colour: string): string {
  const key = colour.trim().toLowerCase()
  if (swatches) {
    const match = Object.entries(swatches).find(([k]) => k.toLowerCase() === key)
    if (match?.[1]) return match[1]
  }
  let hash = 0
  for (let i = 0; i < colour.length; i++) hash = (hash * 31 + colour.charCodeAt(i)) % 360
  return `hsl(${hash} 28% 72%)`
}
