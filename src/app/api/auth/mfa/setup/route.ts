import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody } from '@/lib/api'
import { requireUser } from '@/lib/auth'
import { generateTotpSecret, totpUri, qrDataUrl, verifyTotp } from '@/lib/totp'

const setupSchema = z.object({})

// Step 1: begin setup. Returns a QR the user scans. Nothing is enabled yet.
export async function POST(request: Request) {
  try {
    await parseBody(request, setupSchema)
    const user = await requireUser()
    if (user.mfaEnabled) {
      return fail('Two factor authentication is already enabled', 400, 'MFA_ALREADY_ENABLED')
    }

    const secret = generateTotpSecret()
    await db.user.update({ where: { id: user.id }, data: { mfaSecret: secret } })

    const uri = totpUri(secret, user.email)
    const qr = await qrDataUrl(uri)

    return ok({
      otpauthUri: uri,
      qrDataUrl: qr,
      secret,
    })
  } catch (error) {
    console.error('[mfa-setup]', error)
    return fail('Could not start two factor setup', 500, 'INTERNAL_ERROR')
  }
}

const enableSchema = z.object({ code: z.string().regex(/^\d{6}$/) })

// Step 2: confirm the first code and activate.
export async function PUT(request: Request) {
  try {
    const body = await parseBody(request, enableSchema)
    const user = await requireUser()
    const secret = await db.user
      .findUnique({ where: { id: user.id }, select: { mfaSecret: true } })
      .then((u) => u?.mfaSecret)
    if (!secret) {
      return fail('Start the setup first', 400, 'MFA_SETUP_MISSING')
    }
    if (!verifyTotp(secret, user.email, body.code)) {
      return fail('That code is not valid. Try the next code from your app.', 401, 'INVALID_CODE')
    }
    await db.user.update({ where: { id: user.id }, data: { mfaEnabled: true } })
    return ok({ mfaEnabled: true })
  } catch (error) {
    console.error('[mfa-enable]', error)
    return fail('Could not enable two factor authentication', 500, 'INTERNAL_ERROR')
  }
}
