import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody } from '@/lib/api'
import { hashToken } from '@/lib/totp'
import { audit } from '@/lib/audit'

const schema = z.object({ token: z.string().min(10) })

export async function POST(request: Request) {
  try {
    const body = await parseBody(request, schema)
    const record = await db.verificationToken.findFirst({
      where: { tokenHash: hashToken(body.token), type: 'EMAIL_VERIFY' },
      include: { user: true },
    })

    if (!record) {
      return fail('This verification link is not valid.', 400, 'TOKEN_INVALID')
    }
    if (record.usedAt) {
      return fail('This verification link was already used.', 400, 'TOKEN_USED')
    }
    if (record.expiresAt < new Date()) {
      return fail('This verification link has expired. Request a new one.', 400, 'TOKEN_EXPIRED')
    }

    await db.$transaction([
      db.user.update({
        where: { id: record.userId },
        data: { emailVerified: true, emailVerifiedAt: new Date() },
      }),
      db.verificationToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
    ])

    await audit({
      actorId: record.userId,
      actorEmail: record.user.email,
      action: 'auth.email_verified',
    })

    return ok({ verified: true, email: record.user.email })
  } catch (error) {
    console.error('[verify-email]', error)
    return fail('Verification failed', 500, 'INTERNAL_ERROR')
  }
}
