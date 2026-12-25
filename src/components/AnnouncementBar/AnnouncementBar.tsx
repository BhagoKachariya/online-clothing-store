import { useText } from '../../hooks/useContent'

export default function AnnouncementBar() {
  const t = useText()
  const content = { announcement: t('announcement') }
  const text = content.announcement?.trim()
  if (!text) return null
  return (
    <div className="bg-ink px-4 py-2 text-center text-[11px] tracking-[0.05em] text-[#f6f4f0] md:text-xs">
      <span className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
        <span aria-hidden="true" className="text-[10px] text-[#d8b86a]">✦</span>
        <span>{text}</span>
        <span aria-hidden="true" className="hidden text-[10px] text-[#d8b86a] sm:inline">✦</span>
      </span>
    </div>
  )
}
