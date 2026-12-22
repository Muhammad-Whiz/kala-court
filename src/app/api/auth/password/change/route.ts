import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, clientMeta } from '@/lib/api'
import { requireUser, verifyPassword, hashPassword } from '@/lib/auth'
import { audit } from '@/lib/audit'

const schema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z
    .string()
    .min(10, 'Password must be at least 10 characters')
    .max(128)
    .regex(/[a-zA-Z]/, 'Password must contain a letter')
    .regex(/[0-9]/, 'Password must contain a number'),
})

export async function POST(request: Request) {
  try {
    const body = await parseBody(request, schema)
    const user = await requireUser()

    const record = await db.user.findUnique({ where: { id: user.id } })
    if (!record) return fail('Account not found', 404, 'NOT_FOUND')

    const valid = await verifyPassword(body.currentPassword, record.passwordHash)
    if (!valid) {
      return fail('Your current password is incorrect', 401, 'INVALID_CREDENTIALS')
    }

    const passwordHash = await hashPassword(body.newPassword)
    await db.$transaction([
      db.user.update({ where: { id: user.id }, data: { passwordHash } }),
      db.session.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ])

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'auth.password_changed',
      ip: meta.ip,
      userAgent: meta.userAgent,
    })

    return ok({ changed: true })
  } catch (error) {
    console.error('[change-password]', error)
    return fail('Could not change password', 500, 'INTERNAL_ERROR')
  }
}
