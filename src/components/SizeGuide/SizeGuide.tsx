import { useRef } from 'react'
import { X } from 'lucide-react'
import { useSizeGuide } from '../../hooks/useHome'
import { Portal, useDialog } from '../Overlay/Overlay'

interface Props { open: boolean; onClose: () => void }

export default function SizeGuide({ open, onClose }: Props) {
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  useDialog(open, onClose, panelRef, closeRef)
  const guide = useSizeGuide()
  const rows = guide.rows ?? []

  return (
    <Portal>
      <div
        className={`fixed inset-0 z-[90] bg-black/40 backdrop-blur-sm transition-opacity duration-200 motion-reduce:transition-none ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="size-guide-title"
        aria-hidden={!open}
        tabIndex={-1}
        className={`fixed left-1/2 top-1/2 z-[100] flex max-h-[90vh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto overscroll-contain rounded-xl border border-ink/10 bg-cream p-6 shadow-2xl transition-all duration-200 ease-out motion-reduce:transition-none ${open ? 'visible scale-100 opacity-100' : 'invisible pointer-events-none scale-95 opacity-0'}`}
      >
        <div className="flex items-center justify-between">
          <h2 id="size-guide-title" className="font-serif text-xl">{guide.heading}</h2>
          <button
            ref={closeRef}
            type="button"
            aria-label="Close size guide"
            onClick={onClose}
            className="rounded-full p-2 transition hover:bg-ink/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none"
          >
            <X size={22} />
          </button>
        </div>
        {guide.intro && <p className="text-sm text-ink/70">{guide.intro}</p>}
        {rows.length > 0 && (
          <div className="overflow-x-auto rounded-lg border border-ink/10">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-ink/10 text-left text-xs uppercase tracking-wider text-ink/60">
                  <th className="py-3 pl-3 pr-4 font-semibold">Size</th>
                  <th className="py-3 pr-4 font-semibold">Bust</th>
                  <th className="py-3 pr-4 font-semibold">Waist</th>
                  <th className="py-3 pr-4 font-semibold">Hips</th>
                  <th className="py-3 pr-3 font-semibold">Fit notes</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={`${r.size}-${i}`} className="border-b border-ink/5 last:border-0">
                    <td className="py-3 pl-3 pr-4 font-medium">{r.size}</td>
                    <td className="py-3 pr-4">{r.bust}</td>
                    <td className="py-3 pr-4">{r.waist}</td>
                    <td className="py-3 pr-4">{r.hips}</td>
                    <td className="py-3 pr-3 text-ink/70">{r.fit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {guide.note && <p className="text-xs text-ink/60">{guide.note}</p>}
      </div>
    </Portal>
  )
}

