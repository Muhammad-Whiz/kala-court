import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody } from '@/lib/api'
import { requireUser, verifyPassword } from '@/lib/auth'
import { audit } from '@/lib/audit'

const schema = z.object({ password: z.string().min(1) })

export async function POST(request: Request) {
  try {
    const body = await parseBody(request, schema)
    const user = await requireUser()

    const record = await db.user.findUnique({ where: { id: user.id } })
    if (!record) return fail('Account not found', 404, 'NOT_FOUND')

    const valid = await verifyPassword(body.password, record.passwordHash)
    if (!valid) {
      return fail('Password is incorrect', 401, 'INVALID_CREDENTIALS')
    }

    await db.user.update({
      where: { id: user.id },
      data: { mfaEnabled: false, mfaSecret: null },
    })
    await audit({ actorId: user.id, actorEmail: user.email, action: 'auth.mfa_disabled' })

    return ok({ mfaEnabled: false })
  } catch (error) {
    console.error('[mfa-disable]', error)
    return fail('Could not disable two factor authentication', 500, 'INTERNAL_ERROR')
  }
}
