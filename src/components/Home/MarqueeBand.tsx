import { useText } from '../../hooks/useContent'
import { useMarquee } from '../../hooks/useHome'

function View({ phrases }: { phrases: string[] }) {
  const t = useText()
  return (
    <div className="marquee-band relative overflow-hidden border-y border-ink bg-ink py-4 text-[#f6f4f0] md:py-5">
      <p className="sr-only">
        {t('MarqueeBand.1')}
      </p>
      <div aria-hidden="true" className="marquee-track">
        {[0, 1].map((copy) => (
          <div key={copy} className={`flex shrink-0 items-center ${copy === 1 ? 'marquee-duplicate' : ''}`}>
            {phrases.map((phrase) => (
              <span key={phrase} className="flex shrink-0 items-center">
                <span className="whitespace-nowrap px-6 font-serif text-xl italic tracking-wide md:px-9 md:text-2xl">{phrase}</span>
                <span className="text-[10px] not-italic text-[#d8b86a]">✦</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function MarqueeBand() {
  const phrases = useMarquee()
  return phrases.length ? <View phrases={phrases} /> : null
}
