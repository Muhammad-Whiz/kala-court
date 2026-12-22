import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody } from '@/lib/api'
import { requireUser } from '@/lib/auth'
import { verifyToken } from '@/lib/jwt'
import { cookies } from 'next/headers'
import { SESSION_COOKIE } from '@/lib/constants'
import { audit } from '@/lib/audit'

export async function GET() {
  try {
    const user = await requireUser()

    const store = await cookies()
    const currentToken = store.get(SESSION_COOKIE)?.value
    const currentClaims = currentToken ? await verifyToken(currentToken) : null

    const sessions = await db.session.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    })

    return ok({
      currentSessionId: currentClaims?.jti ?? null,
      sessions: sessions.map((s) => ({
        id: s.tokenId,
        device: s.device,
        userAgent: s.userAgent,
        ip: s.ip,
        createdAt: s.createdAt,
        expiresAt: s.expiresAt,
        revoked: Boolean(s.revokedAt) || s.expiresAt < new Date(),
        current: s.tokenId === currentClaims?.jti,
      })),
    })
  } catch (error) {
    console.error('[sessions-list]', error)
    return fail('Could not load sessions', 500, 'INTERNAL_ERROR')
  }
}

const schema = z.object({
  sessionId: z.string().optional(),
  revokeAllOthers: z.boolean().optional(),
})

export async function POST(request: Request) {
  try {
    const body = await parseBody(request, schema)
    const user = await requireUser()

    const store = await cookies()
    const currentToken = store.get(SESSION_COOKIE)?.value
    const currentClaims = currentToken ? await verifyToken(currentToken) : null

    if (body.revokeAllOthers) {
      await db.session.updateMany({
        where: {
          userId: user.id,
          revokedAt: null,
          tokenId: { not: currentClaims?.jti ?? '' },
        },
        data: { revokedAt: new Date() },
      })
    } else if (body.sessionId) {
      await db.session.updateMany({
        where: { userId: user.id, tokenId: body.sessionId },
        data: { revokedAt: new Date() },
      })
    } else {
      return fail('Nothing to revoke', 400, 'BAD_REQUEST')
    }

    await audit({ actorId: user.id, actorEmail: user.email, action: 'auth.session_revoked' })
    return ok({ revoked: true })
  } catch (error) {
    console.error('[sessions-revoke]', error)
    return fail('Could not revoke session', 500, 'INTERNAL_ERROR')
  }
}
