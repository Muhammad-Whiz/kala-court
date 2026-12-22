import 'server-only'
import { cookies } from 'next/headers'
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale, type Locale } from './config'

/**
 * Reads the preferred public-site locale from the kala_locale cookie.
 * Server components call this; the cookie is set by the public language
 * toggle. Falls back to English for guests and unset cookies.
 */
export async function getPreferredLocale(): Promise<Locale> {
  const store = await cookies()
  const value = store.get(LOCALE_COOKIE)?.value
  return isLocale(value) ? value : DEFAULT_LOCALE
}
