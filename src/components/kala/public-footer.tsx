import Link from 'next/link'
import { Wordmark } from './wordmark'
import { tFor, type DictKey } from '@/lib/i18n/dictionaries'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n/config'

// Footer columns keyed to the dictionary so the footer renders in the
// preferred public locale. Court directory ships under Resources with
// SYSTEM 13.
const FOOTER_COLUMNS: { titleKey: DictKey; links: { href: string; key: DictKey }[] }[] = [
  {
    titleKey: 'footer.platform',
    links: [
      { href: '/how-it-works', key: 'footer.howItWorks' },
      { href: '/find-a-lawyer', key: 'footer.findLawyer' },
      { href: '/pricing', key: 'footer.pricing' },
      { href: '/intelligence', key: 'footer.intelligence' },
      { href: '/vault', key: 'footer.vault' },
    ],
  },
  {
    titleKey: 'footer.audiences',
    links: [
      { href: '/for-individuals', key: 'footer.forIndividuals' },
      { href: '/for-lawyers', key: 'footer.forLawyers' },
      { href: '/for-law-firms', key: 'footer.forLawFirms' },
      { href: '/for-institutions', key: 'footer.forInstitutions' },
    ],
  },
  {
    titleKey: 'footer.resources',
    links: [
      { href: '/resources', key: 'footer.legalResources' },
      { href: '/courts', key: 'footer.courtDirectory' },
      { href: '/library', key: 'footer.knowledgeLibrary' },
      { href: '/faq', key: 'footer.faq' },
      { href: '/contact', key: 'footer.contact' },
    ],
  },
  {
    titleKey: 'footer.company',
    links: [
      { href: '/about', key: 'footer.aboutKala' },
      { href: '/vision', key: 'footer.vision' },
      { href: '/security', key: 'footer.security' },
      { href: '/privacy', key: 'footer.privacy' },
      { href: '/terms', key: 'footer.terms' },
    ],
  },
]

export function PublicFooter({ locale = DEFAULT_LOCALE }: { locale?: Locale }) {
  const t = tFor(locale)
  const rtl = locale === 'ur'

  return (
    <footer className="mt-auto bg-dark-canvas text-white">
      <div className="kc-container py-16">
        <div className="grid gap-12 md:grid-cols-[1.2fr_2fr]">
          <div>
            <Wordmark tone="light" size="md" className="kc-latin" />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/60">
              {t('footer.tagline')}
            </p>
            <p className="mt-6 text-xs text-white/40 tnum kc-latin">
              {t('footer.entity')}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {FOOTER_COLUMNS.map((column) => (
              <div key={column.titleKey}>
                <h3 className="eyebrow text-gold-bright">{t(column.titleKey)}</h3>
                <ul className="mt-4 space-y-2.5">
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="text-sm text-white/70 kc-transition hover:text-gold-bright"
                      >
                        {t(link.key)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-14 flex flex-col gap-4 border-t border-white/10 pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-white/50">{t('footer.disclaimer')}</p>
          <p className={rtl ? 'text-xs text-white/50' : 'text-xs text-white/50 tnum'}>
            {new Date().getFullYear()} {t('footer.rights')}
          </p>
        </div>
      </div>
    </footer>
  )
}
