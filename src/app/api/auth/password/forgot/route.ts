import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, parseBody, clientMeta } from '@/lib/api'
import { sendEmail, passwordResetEmailBody } from '@/lib/mailer'
import { randomBytes } from 'crypto'
import { hashToken } from '@/lib/totp'
import { audit } from '@/lib/audit'

const schema = z.object({ email: z.string().email() })

export async function POST(request: Request) {
  try {
    const body = await parseBody(request, schema)
    const email = body.email.toLowerCase().trim()
    const user = await db.user.findUnique({ where: { email } })

    // Always return success so the endpoint cannot be used to enumerate accounts.
    if (user) {
      const rawToken = randomBytes(32).toString('base64url')
      await db.verificationToken.create({
        data: {
          userId: user.id,
          type: 'PASSWORD_RESET',
          tokenHash: hashToken(rawToken),
          expiresAt: new Date(Date.now() + 3600 * 1000),
        },
      })

      const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL || ''}/reset-password?token=${rawToken}`
      await sendEmail({
        to: email,
        subject: 'Reset your Kala Court password',
        body: passwordResetEmailBody(user.name, resetUrl),
        link: resetUrl,
      })

      const meta = clientMeta(request)
      await audit({
        actorId: user.id,
        actorEmail: email,
        action: 'auth.password_reset_requested',
        ip: meta.ip,
        userAgent: meta.userAgent,
      })

      return ok({
        delivered: false,
        emailProviderConnected: false,
        resetUrlDevOnly: process.env.NODE_ENV !== 'production' ? resetUrl : undefined,
      })
    }

    return ok({ delivered: false, emailProviderConnected: false })
  } catch (error) {
    console.error('[forgot-password]', error)
    return fail_500()
  }
}

function fail_500() {
  return Response.json(
    { error: { code: 'INTERNAL_ERROR', message: 'Request failed' } },
    { status: 500 }
  )
}
