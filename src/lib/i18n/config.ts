// Locale configuration for the Kala Court public website translation layer.
// The locale is stored in a first-party cookie that server components read
// through getPreferredLocale() in ./server.

export const LOCALES = ['en', 'ur'] as const
export type Locale = (typeof LOCALES)[number]

export const LOCALE_COOKIE = 'kala_locale'
export const DEFAULT_LOCALE: Locale = 'en'

// Urdu renders right to left; every other supported locale is left to right.
export function isRtl(locale: Locale): boolean {
  return locale === 'ur'
}

export function isLocale(value: string | undefined | null): value is Locale {
  return value === 'en' || value === 'ur'
}
