import 'server-only'
import * as OTPAuth from 'otpauth'
import QRCode from 'qrcode'
import { createHash } from 'crypto'

export function generateTotpSecret(): string {
  return new OTPAuth.Secret({ size: 20 }).base32
}

function totpFor(secretBase32: string, email: string): OTPAuth.TOTP {
  return new OTPAuth.TOTP({
    issuer: 'Kala Court',
    label: email,
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(secretBase32),
  })
}

export function totpUri(secretBase32: string, email: string): string {
  return totpFor(secretBase32, email).toString()
}

export function verifyTotp(
  secretBase32: string,
  email: string,
  token: string,
  window = 1
): boolean {
  const delta = totpFor(secretBase32, email).validate({
    token,
    window,
  })
  return delta !== null
}

export async function qrDataUrl(uri: string): Promise<string> {
  return QRCode.toDataURL(uri, {
    margin: 1,
    width: 240,
    color: { dark: '#0C0D0F', light: '#FFFFFF' },
  })
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}
