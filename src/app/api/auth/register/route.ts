import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { hashPassword } from '@/lib/auth'
import { ok, fail, parseBody, clientMeta } from '@/lib/api'
import { audit } from '@/lib/audit'
import { slugify } from '@/lib/ids'
import { sendEmail, verificationEmailBody } from '@/lib/mailer'
import { randomBytes, createHash } from 'crypto'

const schema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email().max(160),
  password: z
    .string()
    .min(10, 'Password must be at least 10 characters')
    .max(128)
    .regex(/[a-zA-Z]/, 'Password must contain a letter')
    .regex(/[0-9]/, 'Password must contain a number'),
  role: z.enum(['CLIENT', 'LAWYER']),
  country: z.string().max(60).optional(),
  city: z.string().max(60).optional(),
  barCouncil: z.string().max(120).optional(),
  barNumber: z.string().max(60).optional(),
  specializations: z.string().max(300).optional(),
})

export async function POST(request: Request) {
  try {
    const body = await parseBody(request, schema)
    const email = body.email.toLowerCase().trim()

    const existing = await db.user.findUnique({ where: { email } })
    if (existing) {
      return fail('An account with this email already exists', 409, 'EMAIL_TAKEN')
    }

    const passwordHash = await hashPassword(body.password)

    const user = await db.user.create({
      data: {
        email,
        name: body.name.trim(),
        passwordHash,
        role: body.role,
        status: 'ACTIVE',
        country: body.country ?? 'Pakistan',
        city: body.city ?? null,
      },
    })

    if (body.role === 'CLIENT') {
      await db.clientProfile.create({ data: { userId: user.id } })
    }

    if (body.role === 'LAWYER') {
      let slug = slugify(body.name) || 'lawyer'
      const slugTaken = await db.lawyerProfile.findUnique({ where: { slug } })
      if (slugTaken) {
        slug = `${slug}-${randomBytes(3).toString('hex')}`
      }
      await db.lawyerProfile.create({
        data: {
          userId: user.id,
          slug,
          barCouncil: body.barCouncil ?? null,
          barNumber: body.barNumber ?? null,
          specializations: body.specializations ?? '',
          city: body.city ?? null,
          verificationStatus: body.barNumber && body.barCouncil ? 'PENDING' : 'UNVERIFIED',
        },
      })
      await db.verificationRequest.create({
        data: { userId: user.id, targetRole: 'LAWYER', status: 'SUBMITTED' },
      })
    }

    // Email verification token, valid for 24 hours.
    const rawToken = randomBytes(32).toString('base64url')
    await db.verificationToken.create({
      data: {
        userId: user.id,
        type: 'EMAIL_VERIFY',
        tokenHash: createHash('sha256').update(rawToken).digest('hex'),
        expiresAt: new Date(Date.now() + 24 * 3600 * 1000),
      },
    })

    const verifyUrl = `${process.env.NEXT_PUBLIC_APP_URL || ''}/verify-email?token=${rawToken}`
    await sendEmail({
      to: email,
      subject: 'Verify your Kala Court account',
      body: verificationEmailBody(user.name, verifyUrl),
      link: verifyUrl,
    })

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: email,
      action: 'auth.register',
      entity: 'User',
      entityId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: { role: body.role },
    })

    const response: Record<string, unknown> = {
      userId: user.id,
      role: user.role,
      emailProviderConnected: false,
    }

    // In development only, the verification link is returned so the flow can
    // be completed without a connected email provider.
    if (process.env.NODE_ENV !== 'production') {
      response.verifyUrl = verifyUrl
    }

    return ok(response, 201)
  } catch (error) {
    console.error('[register]', error)
    if (error instanceof z.ZodError) {
      const first = error.issues[0]
      return fail(`${first.path.join('.') || 'input'}: ${first.message}`, 422, 'VALIDATION_ERROR')
    }
    const message = error instanceof Error ? error.message : 'Registration failed'
    return fail(message, 500, 'INTERNAL_ERROR')
  }
}
