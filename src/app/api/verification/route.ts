import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { ok, fail, withRole, parseBody, handleApiError, clientMeta } from '@/lib/api'
import { db } from '@/lib/db'
import { audit } from '@/lib/audit'
import { VERIFICATION_STATUS } from '@/lib/constants'

export const dynamic = 'force-dynamic'

const CREDENTIAL_TYPES = ['BAR_LICENSE', 'LAW_DEGREE', 'MEMBERSHIP', 'IDENTITY'] as const

const credentialSchema = z.object({
  type: z.enum(CREDENTIAL_TYPES),
  authority: z.string().trim().min(2, 'Authority must be at least 2 characters').max(160),
  number: z.string().trim().max(120).optional(),
  issuedDate: z.string().optional(),
  expiresAt: z.string().optional(),
})

const submitSchema = z.object({
  barCouncil: z.string().trim().min(2, 'Bar council is required').max(160),
  barNumber: z.string().trim().min(1, 'Bar number is required').max(80),
  jurisdiction: z.string().trim().max(120).optional(),
  credentials: z.array(credentialSchema).max(20).optional(),
})

function parseOptionalDate(value: string | undefined): Date | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

// LAWYER sees own verification requests, credentials and profile status.
export async function GET() {
  return withRole(['LAWYER', 'FIRM_ADMIN'], async (user) => {
    try {
      const profile = await db.lawyerProfile.findUnique({
        where: { userId: user.id },
        select: {
          id: true,
          verificationStatus: true,
          verificationNotes: true,
          verifiedAt: true,
          barCouncil: true,
          barNumber: true,
          licenseJurisdiction: true,
        },
      })

      if (!profile) return fail('Lawyer profile not found', 404, 'NOT_FOUND')

      const [requests, credentials] = await Promise.all([
        db.verificationRequest.findMany({
          where: { userId: user.id, targetRole: 'LAWYER' },
          orderBy: { submittedAt: 'desc' },
          take: 10,
          select: {
            id: true,
            status: true,
            submittedAt: true,
            reviewedAt: true,
            notes: true,
          },
        }),
        db.professionalCredential.findMany({
          where: { lawyerProfileId: profile.id },
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            type: true,
            authority: true,
            number: true,
            issuedDate: true,
            expiresAt: true,
            verificationStatus: true,
            verificationNotes: true,
          },
        }),
      ])

      return ok({
        verificationStatus: profile.verificationStatus,
        verificationNotes: profile.verificationNotes,
        verifiedAt: profile.verifiedAt,
        barCouncil: profile.barCouncil,
        barNumber: profile.barNumber,
        licenseJurisdiction: profile.licenseJurisdiction,
        requests,
        credentials,
      })
    } catch (error) {
      return handleApiError(error)
    }
  })
}

// LAWYER submits identity and bar credentials for manual review.
// Honest contract: this is reviewed by humans on the platform team.
export async function POST(request: NextRequest) {
  return withRole(['LAWYER', 'FIRM_ADMIN'], async (user) => {
    try {
      const body = await parseBody(request, submitSchema)

      const profile = await db.lawyerProfile.findUnique({
        where: { userId: user.id },
        select: { id: true, verificationStatus: true },
      })
      if (!profile) return fail('Lawyer profile not found', 404, 'NOT_FOUND')

      const openRequest = await db.verificationRequest.findFirst({
        where: {
          userId: user.id,
          targetRole: 'LAWYER',
          status: { in: ['SUBMITTED', 'UNDER_REVIEW'] },
        },
        select: { id: true, status: true, submittedAt: true },
      })
      if (openRequest) {
        return fail('A verification request is already under review', 409, 'REQUEST_IN_REVIEW')
      }

      const updatedProfile = await db.lawyerProfile.update({
        where: { id: profile.id },
        data: {
          barCouncil: body.barCouncil,
          barNumber: body.barNumber,
          licenseJurisdiction: body.jurisdiction?.trim() || null,
          verificationStatus: VERIFICATION_STATUS.PENDING,
        },
        select: { id: true, verificationStatus: true },
      })

      // Upsert credentials, matched on profile + type + authority so
      // resubmissions update the same rows instead of duplicating them.
      for (const credential of body.credentials ?? []) {
        const existing = await db.professionalCredential.findFirst({
          where: {
            lawyerProfileId: profile.id,
            type: credential.type,
            authority: credential.authority,
          },
          select: { id: true },
        })
        const issuedDate = parseOptionalDate(credential.issuedDate)
        const expiresAt = parseOptionalDate(credential.expiresAt)
        if (existing) {
          await db.professionalCredential.update({
            where: { id: existing.id },
            data: {
              number: credential.number ?? null,
              issuedDate,
              expiresAt,
              verificationStatus: VERIFICATION_STATUS.PENDING,
            },
          })
        } else {
          await db.professionalCredential.create({
            data: {
              lawyerProfileId: profile.id,
              type: credential.type,
              authority: credential.authority,
              number: credential.number ?? null,
              issuedDate,
              expiresAt,
              verificationStatus: VERIFICATION_STATUS.PENDING,
            },
          })
        }
      }

      const verificationRequest = await db.verificationRequest.create({
        data: {
          userId: user.id,
          targetRole: 'LAWYER',
          status: 'SUBMITTED',
        },
        select: {
          id: true,
          status: true,
          submittedAt: true,
        },
      })

      const meta = clientMeta(request)
      await audit({
        actorId: user.id,
        actorEmail: user.email,
        action: 'VERIFICATION_SUBMITTED',
        entity: 'VerificationRequest',
        entityId: verificationRequest.id,
        ip: meta.ip,
        userAgent: meta.userAgent,
        metadata: {
          barCouncil: body.barCouncil,
          credentialCount: body.credentials?.length ?? 0,
        },
      })

      return ok(
        {
          request: verificationRequest,
          verificationStatus: updatedProfile.verificationStatus,
          note:
            'Verification is reviewed manually by the Kala Court platform team. We check your bar council records and credentials, usually within a few working days. Your profile stays hidden from the public directory until the review is approved, and you will be notified of the decision.',
        },
        201
      )
    } catch (error) {
      return handleApiError(error)
    }
  })
}
