import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, clientMeta } from '@/lib/api'
import { hashPassword } from '@/lib/auth'
import { hashToken } from '@/lib/totp'
import { audit } from '@/lib/audit'

const schema = z.object({
  token: z.string().min(10),
  password: z
    .string()
    .min(10, 'Password must be at least 10 characters')
    .max(128)
    .regex(/[a-zA-Z]/, 'Password must contain a letter')
    .regex(/[0-9]/, 'Password must contain a number'),
})

export async function POST(request: Request) {
  try {
    const body = await parseBody(request, schema)
    const record = await db.verificationToken.findFirst({
      where: { tokenHash: hashToken(body.token), type: 'PASSWORD_RESET' },
      include: { user: true },
    })

    if (!record) {
      return fail('This reset link is not valid.', 400, 'TOKEN_INVALID')
    }
    if (record.usedAt) {
      return fail('This reset link was already used.', 400, 'TOKEN_USED')
    }
    if (record.expiresAt < new Date()) {
      return fail('This reset link has expired. Request a new one.', 400, 'TOKEN_EXPIRED')
    }

    const passwordHash = await hashPassword(body.password)

    await db.$transaction([
      db.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      }),
      db.verificationToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
      // Revoke every existing session after a password reset.
      db.session.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ])

    const meta = clientMeta(request)
    await audit({
      actorId: record.userId,
      actorEmail: record.user.email,
      action: 'auth.password_reset_completed',
      ip: meta.ip,
      userAgent: meta.userAgent,
    })

    return ok({ reset: true })
  } catch (error) {
    console.error('[reset-password]', error)
    if (error instanceof z.ZodError) {
      const first = error.issues[0]
      return fail(`${first.path.join('.') || 'input'}: ${first.message}`, 422, 'VALIDATION_ERROR')
    }
    return fail('Reset failed', 500, 'INTERNAL_ERROR')
  }
}
