import { api } from '../lib/api'

const MAX_EDGE = 1200

async function compress(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) return file
  if (file.type === 'image/svg+xml') return file
  const bitmap = await new Promise<ImageBitmap | HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => { URL.revokeObjectURL(url); resolve(img) }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read image')) }
    img.src = url
  })
  const w = 'width' in bitmap ? bitmap.width : 0
  const h = 'height' in bitmap ? bitmap.height : 0
  if (!w || !h) return file
  const scale = Math.min(1, MAX_EDGE / Math.max(w, h))
  const cw = Math.max(1, Math.round(w * scale))
  const ch = Math.max(1, Math.round(h * scale))
  const canvas = document.createElement('canvas')
  canvas.width = cw
  canvas.height = ch
  const ctx = canvas.getContext('2d')
  if (!ctx) return file
  const isPng = file.type === 'image/png'
  if (!isPng) {
    ctx.fillStyle = '#fbf7f0'
    ctx.fillRect(0, 0, cw, ch)
  }
  ctx.drawImage(bitmap as CanvasImageSource, 0, 0, cw, ch)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, isPng ? 'image/png' : 'image/jpeg', isPng ? undefined : 0.82))
  return blob && (!isPng || blob.size < file.size) ? blob : file
}

/** Compress + upload an image to the backend. Returns a public URL. */
export async function saveImage(file: File): Promise<string> {
  const blob = await compress(file)
  const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg'
  const renamed = new File([blob], file.name, { type: mime })
  const { url } = await api.upload.image(renamed)
  return url
}

export async function deleteImage(ref?: string) {
  // Cloudinary images persist; no client-side cleanup needed
}

export async function clearImages() {
  // No client-side image store to clear
}

export function isDirectImageRef(ref?: string) {
  return !!ref && (/^(https?:|data:|blob:|\/)/.test(ref))
}

export async function resolveImage(ref: string): Promise<string | null> {
  if (isDirectImageRef(ref)) return ref
  return null
}

export function useImageSrc(ref?: string): string | null {
  if (!ref) return null
  return isDirectImageRef(ref) ? ref : null
}

