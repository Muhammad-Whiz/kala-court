import { z } from 'zod'
import { db } from '@/lib/db'
import { verifyPassword, createSessionForUser } from '@/lib/auth'
import { ok, fail, parseBody, clientMeta } from '@/lib/api'
import { audit } from '@/lib/audit'
import { signToken } from '@/lib/jwt'

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

const MFA_CHALLENGE_TTL_SECONDS = 300

export async function POST(request: Request) {
  try {
    const body = await parseBody(request, schema)
    const email = body.email.toLowerCase().trim()
    const meta = clientMeta(request)

    const user = await db.user.findUnique({ where: { email } })
    if (!user) {
      await audit({
        actorEmail: email,
        action: 'auth.login_failed',
        ip: meta.ip,
        userAgent: meta.userAgent,
        metadata: { reason: 'unknown_email' },
      })
      return fail('Incorrect email or password', 401, 'INVALID_CREDENTIALS')
    }

    if (user.status === 'SUSPENDED') {
      return fail('This account is suspended. Contact support.', 403, 'ACCOUNT_SUSPENDED')
    }
    if (user.status === 'DEACTIVATED') {
      return fail('This account has been deactivated.', 403, 'ACCOUNT_DEACTIVATED')
    }

    const valid = await verifyPassword(body.password, user.passwordHash)
    if (!valid) {
      await audit({
        actorId: user.id,
        actorEmail: email,
        action: 'auth.login_failed',
        ip: meta.ip,
        userAgent: meta.userAgent,
        metadata: { reason: 'bad_password' },
      })
      return fail('Incorrect email or password', 401, 'INVALID_CREDENTIALS')
    }

    if (user.mfaEnabled && user.mfaSecret) {
      const challenge = await signToken(
        { sub: user.id, jti: 'mfa', role: user.role, name: user.name, typ: 'mfa_challenge' },
        MFA_CHALLENGE_TTL_SECONDS
      )
      return ok({ mfaRequired: true, challengeToken: challenge })
    }

    await createSessionForUser(user, meta)
    await audit({
      actorId: user.id,
      actorEmail: email,
      action: 'auth.login',
      ip: meta.ip,
      userAgent: meta.userAgent,
    })

    return ok({
      mfaRequired: false,
      user: { id: user.id, name: user.name, role: user.role },
    })
  } catch (error) {
    console.error('[login]', error)
    return fail('Sign in failed', 500, 'INTERNAL_ERROR')
  }
}
