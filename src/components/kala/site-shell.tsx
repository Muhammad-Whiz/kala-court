import { PublicHeader } from './public-header'
import { PublicFooter } from './public-footer'
import { getSessionUser } from '@/lib/auth'
import { getPreferredLocale } from '@/lib/i18n/server'
import { isRtl } from '@/lib/i18n/config'
import { cn } from '@/lib/utils'

export async function SiteShell({ children }: { children: React.ReactNode }) {
  const [user, locale] = await Promise.all([getSessionUser(), getPreferredLocale()])
  const rtl = isRtl(locale)

  return (
    <div
      lang={locale}
      dir={rtl ? 'rtl' : 'ltr'}
      className={cn('flex min-h-screen flex-col bg-canvas', rtl && 'locale-ur')}
    >
      <PublicHeader authed={Boolean(user)} locale={locale} />
      <main className="flex-1">{children}</main>
      <PublicFooter locale={locale} />
    </div>
  )
}
