// Edge-safe JWT helpers. Used by middleware and server code.
import { SignJWT, jwtVerify, JWTPayload } from 'jose'

const secret = new TextEncoder().encode(
  process.env.AUTH_SECRET || 'dev-only-secret-change-me'
)

export interface SessionClaims extends JWTPayload {
  sub: string
  jti: string
  role: string
  name: string
  mfa?: boolean
  typ?: 'session' | 'mfa_challenge'
}

export async function signToken(
  payload: Omit<SessionClaims, 'iat' | 'exp'>,
  ttlSeconds: number
): Promise<string> {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setIssuer('kala-court')
    .setExpirationTime(Math.floor(Date.now() / 1000) + ttlSeconds)
    .sign(secret)
}

export async function verifyToken(
  token: string
): Promise<SessionClaims | null> {
  try {
    const { payload } = await jwtVerify(token, secret, { issuer: 'kala-court' })
    return payload as SessionClaims
  } catch {
    return null
  }
}
