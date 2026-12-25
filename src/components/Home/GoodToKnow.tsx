import { useText } from '../../hooks/useContent'
import { useGoodToKnow } from '../../hooks/useHome'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import ScrollReveal from '../ScrollReveal/ScrollReveal'


const helpLink =
  'text-[11px] font-semibold uppercase tracking-[0.18em] text-ink/65 underline decoration-ink/25 underline-offset-[6px] transition-colors hover:text-ink hover:decoration-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink motion-reduce:transition-none'

function View({ faqs }: { faqs: any[] }) {
  const t = useText()
  const [open, setOpen] = useState(0)

  return (
    <section className="container-page py-16 md:py-24" aria-labelledby="faq-heading">
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
        <ScrollReveal className="lg:col-span-5">
          <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-ink/45">
            <span aria-hidden="true" className="h-px w-8 bg-[#a8802f]" />
            {t('GoodToKnow.1')}
          </p>
          <h2 id="faq-heading" className="mt-4 font-serif text-4xl leading-[1.05] tracking-tight md:text-5xl">
            {t('GoodToKnow.2')}
            <span className="block italic">{t('GoodToKnow.3')}</span>
          </h2>
          <p className="mt-5 max-w-md text-base leading-relaxed text-ink/65">
            {t('GoodToKnow.4')}
          </p>
          <div className="mt-8 flex flex-wrap gap-x-7 gap-y-4">
            <Link to="/contact#size-guide" className={helpLink}>{t('GoodToKnow.5')}</Link>
            <Link to="/contact#shipping-returns" className={helpLink}>{t('GoodToKnow.6')}</Link>
            <Link to="/contact" className={helpLink}>{t('GoodToKnow.7')}</Link>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={120} className="lg:col-span-7">
          <div className="border-t border-ink/15">
            {faqs.map((faq, i) => {
              const isOpen = open === i
              return (
                <div key={faq.q} className="border-b border-ink/10">
                  <h3 className="m-0">
                    <button
                      type="button"
                      id={`faq-button-${i}`}
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${i}`}
                      onClick={() => setOpen(isOpen ? -1 : i)}
                      className="group flex w-full items-start gap-4 py-5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink md:gap-6 md:py-6"
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-1 font-serif text-sm transition-colors duration-300 motion-reduce:transition-none ${isOpen ? 'text-[#a8802f]' : 'text-ink/35'}`}
                      >
                        {t('GoodToKnow.8')}{i + 1}
                      </span>
                      <span className="flex-1 font-serif text-xl font-normal leading-snug md:text-2xl">{faq.q}</span>
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center border transition-colors duration-300 motion-reduce:transition-none ${
                          isOpen ? 'border-ink bg-ink text-white' : 'border-ink/20 text-ink group-hover:border-ink'
                        }`}
                      >
                        <Plus
                          size={15}
                          className={`transition-transform duration-300 ease-out motion-reduce:transition-none ${isOpen ? 'rotate-45' : ''}`}
                        />
                      </span>
                    </button>
                  </h3>
                  <div
                    id={`faq-panel-${i}`}
                    role="region"
                    aria-labelledby={`faq-button-${i}`}
                    aria-hidden={!isOpen}
                    className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${
                      isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p
                        className={`pb-6 pl-7 pr-10 text-sm leading-relaxed text-ink/65 transition-opacity duration-300 motion-reduce:transition-none md:pl-10 md:pr-16 ${
                          isOpen ? 'opacity-100' : 'opacity-0'
                        }`}
                      >
                        {faq.a}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </ScrollReveal>
      </div>
    </section>
  )
}

export default function GoodToKnow() {
  const faqs = useGoodToKnow()
  return faqs.length ? <View faqs={faqs} /> : null
}
