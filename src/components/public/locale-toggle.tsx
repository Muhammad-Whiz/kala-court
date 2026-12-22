'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { apiPost } from '@/lib/api-client'
import type { Locale } from '@/lib/i18n/config'

/**
 * Segmented English / Urdu switcher for the public website. Persists the
 * preference through POST /api/locale (which sets the kala_locale cookie) and
 * refreshes the server components, which re-render with the matching
 * dictionary, language and direction.
 */
export function LocaleToggle({ locale }: { locale: Locale }) {
  const router = useRouter()
  const [pending, setPending] = React.useState(false)

  async function switchTo(next: Locale) {
    if (next === locale || pending) return
    setPending(true)
    try {
      await apiPost('/api/locale', { locale: next })
      router.refresh()
    } catch {
      // Leave the current locale active; the toggle stays usable.
    } finally {
      setPending(false)
    }
  }

  return (
    <div
      role="group"
      aria-label="Language / زبان"
      className="flex items-center rounded-full border border-hairline bg-elevated p-0.5"
    >
      {(['en', 'ur'] as const).map((value) => (
        <button
          key={value}
          type="button"
          onClick={() => switchTo(value)}
          disabled={pending}
          aria-pressed={locale === value}
          className={cn(
            'rounded-full px-2.5 py-1 text-[12px] font-medium kc-transition',
            value === 'ur' ? 'leading-relaxed' : '',
            locale === value
              ? 'bg-gold-tint text-gold-hover'
              : 'text-ink-tertiary hover:text-ink'
          )}
        >
          {value === 'en' ? 'EN' : 'اردو'}
        </button>
      ))}
    </div>
  )
}
