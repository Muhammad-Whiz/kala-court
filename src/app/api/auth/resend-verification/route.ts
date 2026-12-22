import { db } from '@/lib/db'
import { ok, fail, clientMeta } from '@/lib/api'
import { requireUser } from '@/lib/auth'
import { sendEmail, verificationEmailBody } from '@/lib/mailer'
import { audit } from '@/lib/audit'
import { randomBytes } from 'crypto'
import { hashToken } from '@/lib/totp'

export async function POST(request: Request) {
  try {
    const user = await requireUser()
    if (user.emailVerified) {
      return fail('Your email is already verified', 400, 'ALREADY_VERIFIED')
    }

    const rawToken = randomBytes(32).toString('base64url')
    await db.verificationToken.create({
      data: {
        userId: user.id,
        type: 'EMAIL_VERIFY',
        tokenHash: hashToken(rawToken),
        expiresAt: new Date(Date.now() + 24 * 3600 * 1000),
      },
    })

    const verifyUrl = `${process.env.NEXT_PUBLIC_APP_URL || ''}/verify-email?token=${rawToken}`
    const result = await sendEmail({
      to: user.email,
      subject: 'Verify your Kala Court account',
      body: verificationEmailBody(user.name, verifyUrl),
      link: verifyUrl,
    })

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'auth.resend_verification',
      ip: meta.ip,
    })

    return ok({
      delivered: result.delivered,
      emailProviderConnected: result.delivered,
      verifyUrlDevOnly: process.env.NODE_ENV !== 'production' ? verifyUrl : undefined,
    })
  } catch (error) {
    console.error('[resend-verification]', error)
    return fail('Could not resend verification', 500, 'INTERNAL_ERROR')
  }
}
