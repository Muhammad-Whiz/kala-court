import { z } from 'zod'
import { db } from '@/lib/db'
import { createSessionForUser } from '@/lib/auth'
import { ok, fail, parseBody, clientMeta } from '@/lib/api'
import { verifyToken } from '@/lib/jwt'
import { audit } from '@/lib/audit'
import { verifyTotp } from '@/lib/totp'

const schema = z.object({
  challengeToken: z.string().min(10),
  code: z.string().regex(/^\d{6}$/, 'Enter the 6 digit code'),
})

export async function POST(request: Request) {
  try {
    const body = await parseBody(request, schema)
    const claims = await verifyToken(body.challengeToken)
    if (!claims || claims.typ !== 'mfa_challenge') {
      return fail('Your sign in session expired. Please sign in again.', 401, 'CHALLENGE_EXPIRED')
    }

    const user = await db.user.findUnique({ where: { id: claims.sub } })
    if (!user || !user.mfaEnabled || !user.mfaSecret) {
      return fail('Two factor authentication is not active on this account', 400, 'MFA_NOT_ENABLED')
    }

    const valid = verifyTotp(user.mfaSecret, user.email, body.code)
    if (!valid) {
      return fail('That code is not valid. Check your authenticator and try again.', 401, 'INVALID_CODE')
    }

    const meta = clientMeta(request)
    await createSessionForUser(user, meta)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'auth.login_mfa',
      ip: meta.ip,
      userAgent: meta.userAgent,
    })

    return ok({ user: { id: user.id, name: user.name, role: user.role } })
  } catch (error) {
    console.error('[mfa-verify-login]', error)
    return fail('Verification failed', 500, 'INTERNAL_ERROR')
  }
}
