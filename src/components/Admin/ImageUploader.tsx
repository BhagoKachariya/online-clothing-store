import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ImagePlus, Link2, Loader2, Trash2, Upload } from 'lucide-react'
import Visual from '../Visual'
import { deleteImage, saveImage } from '../../lib/images'
import { cx, useToast } from './ui'

const overlayBtn = 'rounded-none bg-white/95 p-1.5 text-ink shadow-sm transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none'
const barBtn = 'inline-flex items-center gap-1.5 rounded-none border border-ink/20 bg-white px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] transition-colors hover:border-ink hover:bg-ink hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-ink/20 disabled:hover:bg-white disabled:hover:text-ink motion-reduce:transition-none'

export default function ImageUploader({ value, onChange, max = 6 }: { value: string[]; onChange: (refs: string[]) => void; max?: number }) {
  const { toast } = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [url, setUrl] = useState('')

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir
    if (j < 0 || j >= value.length) return
    const next = [...value]
    ;[next[i], next[j]] = [next[j], next[i]]
    onChange(next)
  }

  const remove = (i: number) => {
    const ref = value[i]
    onChange(value.filter((_, idx) => idx !== i))
    if (ref && !ref.startsWith('http') && !ref.startsWith('/')) void deleteImage(ref)
  }

  const onFiles = async (files: FileList | null) => {
    if (!files || !files.length) return
    const room = max - value.length
    const list = Array.from(files).slice(0, Math.max(0, room))
    if (!list.length) { toast(`Maximum ${max} images per product.`, 'error'); return }
    if (files.length > list.length) toast(`Only ${list.length} added (limit ${max}).`, 'info')
    setBusy(true)
    const added: string[] = []
    try {
      for (const f of list) {
        if (!f.type.startsWith('image/')) { toast(`${f.name} is not an image.`, 'error'); continue }
        if (f.size > 15 * 1024 * 1024) { toast(`${f.name} is larger than 15 MB.`, 'error'); continue }
        try { added.push(await saveImage(f)) } catch (e) { toast(e instanceof Error ? e.message : 'Upload failed.', 'error') }
      }
      if (added.length) onChange([...value, ...added])
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const addUrl = () => {
    const ref = url.trim()
    if (!ref) return
    if (value.length >= max) { toast(`Maximum ${max} images per product.`, 'error'); return }
    onChange([...value, ref])
    setUrl('')
  }

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {value.map((ref, i) => (
          <div key={ref + i} className="group relative overflow-hidden rounded-none border border-ink/10 bg-[#f6f4f0]">
            <Visual id={ref} className="aspect-[4/5] w-full" />
            {i === 0 && <span className="absolute left-1.5 top-1.5 rounded-none bg-ink px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-white">Cover</span>}
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-black/55 p-1.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 motion-reduce:transition-none">
              <div className="flex gap-1">
                <button type="button" aria-label={`Move image ${i + 1} earlier`} disabled={i === 0} onClick={() => move(i, -1)} className={overlayBtn}><ArrowLeft size={13} /></button>
                <button type="button" aria-label={`Move image ${i + 1} later`} disabled={i === value.length - 1} onClick={() => move(i, 1)} className={overlayBtn}><ArrowRight size={13} /></button>
              </div>
              <button type="button" aria-label={`Remove image ${i + 1}`} onClick={() => remove(i)} className={cx(overlayBtn, 'text-sale hover:bg-red-50')}><Trash2 size={13} /></button>
            </div>
          </div>
        ))}
        {value.length < max && (
          <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} aria-busy={busy}
            className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-2 rounded-none border border-dashed border-ink/25 text-ink/50 transition hover:border-ink hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-wait disabled:opacity-60 motion-reduce:transition-none">
            {busy ? <Loader2 size={22} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <ImagePlus size={22} aria-hidden="true" />}
            <span className="px-2 text-center text-xs">{busy ? 'Uploading…' : 'Upload images'}</span>
          </button>
        )}
      </div>
      <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" tabIndex={-1} aria-hidden="true" onChange={(e) => void onFiles(e.target.files)} />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className={barBtn} onClick={() => fileRef.current?.click()} disabled={busy || value.length >= max}>
          <Upload size={13} aria-hidden="true" /> Choose files
        </button>
        <span className="text-xs text-ink/40" aria-hidden="true">or</span>
        <div className="flex min-w-[220px] flex-1 items-center gap-1">
          <Link2 size={14} className="shrink-0 text-ink/40" aria-hidden="true" />
          <input value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addUrl() } }}
            aria-label="Image URL or filename"
            className="w-full min-w-0 rounded-none border border-ink/20 px-2.5 py-1.5 text-xs outline-none transition-colors focus:border-ink focus-visible:ring-2 focus-visible:ring-ink/10"
            placeholder="Paste image URL or filename (e.g. p4-1)" />
          <button type="button" onClick={addUrl} disabled={!url.trim() || value.length >= max} className={barBtn}>Add</button>
        </div>
      </div>
      <p className="mt-2 text-xs text-ink/50">First image is the cover. Uploads are resized to 1200 px and stored in this browser. Up to {max} images.</p>
      <p className="sr-only" role="status" aria-live="polite">{busy ? 'Uploading images…' : ''}</p>
    </div>
  )
}
