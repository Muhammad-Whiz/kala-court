// Pure formatting helpers for the Kala Network module.
// Safe to import from both server and client code.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Masks an email like a***@gmail.com so client contact data
 * is never exposed in full inside the lawyer CRM.
 */
export function maskEmail(email: string | null | undefined): string {
  if (!email) return ''
  if (!EMAIL_RE.test(email)) return '***'
  const at = email.indexOf('@')
  const local = email.slice(0, at)
  const domain = email.slice(at)
  const head = local.slice(0, 1)
  return `${head}***${domain}`
}

/**
 * Masks a credential or bar number like AB-****123.
 * Keeps the first 2 and last 3 characters only.
 */
export function maskIdentifier(value: string | null | undefined): string {
  if (!value) return 'On file, withheld'
  const trimmed = value.trim()
  if (trimmed.length <= 5) return `****${trimmed.slice(-2)}`
  return `${trimmed.slice(0, 2)}****${trimmed.slice(-3)}`
}

/**
 * First word of a full name, used to show review authors
 * with first-name-only privacy.
 */
export function firstNameOf(name: string | null | undefined): string {
  if (!name) return 'Client'
  const first = name.trim().split(/\s+/)[0]
  return first || 'Client'
}

/**
 * Splits a comma separated database field into a clean list.
 */
export function splitList(value: string | null | undefined): string[] {
  if (!value) return []
  return value
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/)
  const first = parts[0]?.[0] ?? ''
  const last = parts.length > 1 ? parts[parts.length - 1][0] : ''
  return (first + last).toUpperCase() || 'K'
}
