'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Wordmark } from './wordmark'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from '@/components/ui/sheet'
import { Menu } from 'lucide-react'
import { cn } from '@/lib/utils'
import { LocaleToggle } from '@/components/public/locale-toggle'
import { tFor, type DictKey } from '@/lib/i18n/dictionaries'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n/config'

// Nav entries with their dictionary keys so the header renders in the
// preferred public locale. The courts entry ships with SYSTEM 13.
const NAV_LINKS: { href: string; key: DictKey }[] = [
  { href: '/how-it-works', key: 'nav.howItWorks' },
  { href: '/find-a-lawyer', key: 'nav.findLawyer' },
  { href: '/courts', key: 'nav.courts' },
  { href: '/pricing', key: 'nav.pricing' },
  { href: '/about', key: 'nav.about' },
]

export function PublicHeader({
  authed,
  locale = DEFAULT_LOCALE,
}: {
  authed: boolean
  locale?: Locale
}) {
  const pathname = usePathname()
  const [open, setOpen] = React.useState(false)
  const t = tFor(locale)

  return (
    <header className="sticky top-0 z-nav kc-glass-header">
      <div className="kc-container">
        <div className="flex h-16 items-center justify-between gap-6">
          <div className="flex items-center gap-10">
            <Wordmark size="md" className="kc-latin" />
            <nav className="hidden items-center gap-8 lg:flex" aria-label="Primary">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'text-sm kc-transition hover:text-gold',
                    pathname.startsWith(link.href)
                      ? 'text-gold font-medium'
                      : 'text-ink-secondary'
                  )}
                >
                  {t(link.key)}
                </Link>
              ))}
            </nav>
          </div>

          <div className="hidden items-center gap-3 lg:flex">
            <LocaleToggle locale={locale} />
            {authed ? (
              <Button asChild className="rounded-full px-5">
                <Link href="/dashboard">{t('nav.openKalaOS')}</Link>
              </Button>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-sm font-medium text-ink-secondary kc-transition hover:text-gold px-2"
                >
                  {t('nav.signIn')}
                </Link>
                <Button asChild className="rounded-full px-5">
                  <Link href="/register">{t('nav.createAccount')}</Link>
                </Button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <LocaleToggle locale={locale} />
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" className="rounded-full" aria-label="Open menu">
                  <Menu className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side={locale === 'ur' ? 'left' : 'right'} className="w-[300px] bg-canvas">
                <SheetTitle className="px-1">
                  <Wordmark size="sm" className="kc-latin" />
                </SheetTitle>
                <nav className="mt-6 flex flex-col gap-1 px-1" aria-label="Mobile">
                  {NAV_LINKS.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setOpen(false)}
                      className="rounded-lg px-3 py-3 text-[15px] text-ink kc-transition hover:bg-gold-tint"
                    >
                      {t(link.key)}
                    </Link>
                  ))}
                  <div className="my-3 h-px bg-hairline" />
                  {authed ? (
                    <Link
                      href="/dashboard"
                      onClick={() => setOpen(false)}
                      className="rounded-lg px-3 py-3 text-[15px] font-medium text-gold"
                    >
                      {t('nav.openKalaOS')}
                    </Link>
                  ) : (
                    <div className="flex flex-col gap-2 pt-1">
                      <Button asChild variant="outline" className="rounded-full">
                        <Link href="/login" onClick={() => setOpen(false)}>{t('nav.signIn')}</Link>
                      </Button>
                      <Button asChild className="rounded-full">
                        <Link href="/register" onClick={() => setOpen(false)}>{t('nav.createAccount')}</Link>
                      </Button>
                    </div>
                  )}
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  )
}
