import { Link } from 'react-router-dom'
import { Facebook, Instagram, Youtube, Mail, MapPin, Phone, CreditCard } from 'lucide-react'
import { useTable } from '../../hooks/useTable'
import { useSite } from '../../hooks/useHome'

const col = 'mb-3 text-base font-semibold text-left'
export default function Footer() {
  const settings = useTable('settings')
  const site = useSite()
  const links = site.footerLinks ?? {}
  const social = settings.socialLinks ?? {}
  const socials = [
    { key: 'instagram', href: social.instagram, Icon: Instagram, label: 'Instagram' },
    { key: 'facebook', href: social.facebook, Icon: Facebook, label: 'Facebook' },
    { key: 'youtube', href: social.youtube, Icon: Youtube, label: 'YouTube' },
  ].filter((s) => !!s.href)
  const payments = site.footerPayments || (settings.paymentMethods ?? []).join(' · ')

  return (
    <footer className="mt-auto border-t border-ink/10 bg-cream-200 pt-14">
      <div className="container-page grid gap-10 pb-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Link to="/" aria-label={`${settings.storeName} — home`} className="inline-block">
            <img src={settings.logo || '/images/logo/aurelia-logo.png'} alt={settings.storeName} className="h-20 w-auto sm:h-24" />
          </Link>
          <p className="mt-3 max-w-xs text-sm text-ink/70">{site.footerAbout}</p>
          {socials.length > 0 && (
            <div className="mt-4 flex gap-3">
              {socials.map(({ key, href, Icon, label }) => (
                <a key={key} href={href} aria-label={label} target="_blank" rel="noreferrer"><Icon size={20} /></a>
              ))}
            </div>
          )}
        </div>
        <div>
          <h3 className={col}>{site.footerQuickHeading}</h3>
          <ul className="space-y-2 text-sm">
            <li><Link to="/collections" className="hover:underline">{links.allCollections}</Link></li>
            <li><Link to="/search" className="hover:underline">{links.search}</Link></li>
            <li><Link to="/wishlist" className="hover:underline">{links.wishlist}</Link></li>
            <li><Link to="/about" className="hover:underline">{links.about}</Link></li>
          </ul>
        </div>
        <div>
          <h3 className={col}>{site.footerSupportHeading}</h3>
          <ul className="space-y-2 text-sm">
            <li><Link to="/contact" className="hover:underline">{links.contact}</Link></li>
            <li><Link to="/cart" className="hover:underline">{links.cart}</Link></li>
            <li><Link to="/contact#shipping-returns" className="hover:underline">{links.shippingReturns}</Link></li>
            <li><Link to="/contact#size-guide" className="hover:underline">{links.sizeGuide}</Link></li>
          </ul>
        </div>
        <div>
          <h3 className={col}>{site.footerContactHeading}</h3>
          <ul className="space-y-2 text-sm">
            <li className="flex gap-2"><MapPin size={16} className="mt-0.5 shrink-0" />{settings.address}</li>
            <li className="flex gap-2"><Phone size={16} className="mt-0.5 shrink-0" />{settings.supportPhone}</li>
            <li className="flex gap-2"><Mail size={16} className="mt-0.5 shrink-0" />{settings.supportEmail}</li>
          </ul>
        </div>
      </div>
      <div className="container-page flex flex-col items-center justify-between gap-3 border-t border-ink/10 py-5 text-xs text-ink/70 sm:flex-row">
        <p>© {new Date().getFullYear()} {settings.storeName}. {site.footerCopyright}</p>
        <p className="flex items-center gap-2"><CreditCard size={16} /> {payments}</p>
      </div>
    </footer>
  )
}

