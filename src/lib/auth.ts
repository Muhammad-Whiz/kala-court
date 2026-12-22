import 'server-only'
import bcrypt from 'bcryptjs'
import { randomUUID } from 'crypto'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createHash } from 'crypto'
import { db } from './db'
import { signToken, verifyToken, type SessionClaims } from './jwt'
import {
  SESSION_COOKIE,
  SESSION_TTL_DAYS,
  ROLES,
  type Role,
} from './constants'

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12)
}

export function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

export function sha256(input: string | Buffer): string {
  return createHash('sha256').update(input).digest('hex')
}

export function totpSecretFor(userSecret: string, email: string): string {
  // Used to derive stable per-user TOTP secrets stored in the database.
  return createHash('sha256').update(`${userSecret}:${email}`).digest('hex')
}

export interface AuthUser {
  id: string
  email: string
  name: string
  role: Role
  status: string
  emailVerified: boolean
  mfaEnabled: boolean
  country: string
  city: string | null
}

export async function createSessionForUser(
  user: { id: string; email: string; name: string; role: string },
  meta: { userAgent?: string; ip?: string } = {}
): Promise<string> {
  const tokenId = randomUUID()
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86400 * 1000)

  await db.session.create({
    data: {
      userId: user.id,
      tokenId,
      userAgent: meta.userAgent?.slice(0, 300) ?? null,
      ip: meta.ip ?? null,
      expiresAt,
    },
  })

  const jwt = await signToken(
    {
      sub: user.id,
      jti: tokenId,
      role: user.role,
      name: user.name,
      typ: 'session',
    },
    SESSION_TTL_DAYS * 86400
  )

  const store = await cookies()
  store.set(SESSION_COOKIE, jwt, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_DAYS * 86400,
  })

  await db.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  })

  return jwt
}

export async function destroyCurrentSession(): Promise<void> {
  const store = await cookies()
  const token = store.get(SESSION_COOKIE)?.value
  if (token) {
    const claims = await verifyToken(token)
    if (claims?.jti) {
      await db.session.updateMany({
        where: { tokenId: claims.jti, revokedAt: null },
        data: { revokedAt: new Date() },
      })
    }
  }
  store.delete(SESSION_COOKIE)
}

export async function getSessionUser(): Promise<AuthUser | null> {
  const store = await cookies()
  const token = store.get(SESSION_COOKIE)?.value
  if (!token) return null

  const claims = await verifyToken(token)
  if (!claims || claims.typ !== 'session') return null

  const session = await db.session.findUnique({
    where: { tokenId: claims.jti },
  })
  if (!session || session.revokedAt || session.expiresAt < new Date()) {
    return null
  }

  const user = await db.user.findUnique({ where: { id: claims.sub } })
  if (!user || user.status === 'SUSPENDED' || user.status === 'DEACTIVATED') {
    return null
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role as Role,
    status: user.status,
    emailVerified: user.emailVerified,
    mfaEnabled: user.mfaEnabled,
    country: user.country,
    city: user.city,
  }
}

export async function requireUser(): Promise<AuthUser> {
  const user = await getSessionUser()
  if (!user) {
    throw new AuthError('Authentication required', 401)
  }
  return user
}

// For server components: redirects instead of throwing.
export async function requirePageUser(): Promise<AuthUser> {
  const user = await getSessionUser()
  if (!user) {
    redirect('/login')
  }
  return user
}

export async function requirePageRole(...roles: Role[]): Promise<AuthUser> {
  const user = await requirePageUser()
  if (!roles.includes(user.role)) {
    redirect('/dashboard')
  }
  return user
}

export async function requireRole(...roles: Role[]): Promise<AuthUser> {
  const user = await requireUser()
  if (!roles.includes(user.role)) {
    throw new AuthError('Insufficient permissions', 403)
  }
  return user
}

export class AuthError extends Error {
  statusCode: number
  constructor(message: string, statusCode = 401) {
    super(message)
    this.statusCode = statusCode
  }
}

export function sessionClaimsFrom(token: string): Promise<SessionClaims | null> {
  return verifyToken(token)
}

export { ROLES }
