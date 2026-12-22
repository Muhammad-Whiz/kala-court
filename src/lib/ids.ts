import { randomBytes } from 'crypto'

const ALPHANUM = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function referenceNumber(prefix = 'KC'): string {
  const year = new Date().getFullYear().toString().slice(-2)
  const bytes = randomBytes(6)
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += ALPHANUM[bytes[i] % ALPHANUM.length]
  }
  return `${prefix}-${year}-${code}`
}

export function invoiceNumber(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const bytes = randomBytes(4)
  let code = ''
  for (let i = 0; i < 5; i++) {
    code += ALPHANUM[bytes[i] % ALPHANUM.length]
  }
  return `INV-${year}${month}-${code}`
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
}

export function shareToken(): string {
  return randomBytes(24).toString('base64url')
}
