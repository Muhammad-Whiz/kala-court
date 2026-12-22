import { NextRequest } from 'next/server'
import { z } from 'zod'
import { fail, ok, parseBody, withRole, clientMeta } from '@/lib/api'
import { db } from '@/lib/db'
import { audit } from '@/lib/audit'
import { notify } from '@/lib/notifications'

const bodySchema = z.object({
  status: z.enum(['UNDER_REVIEW', 'APPROVED', 'REJECTED']),
  notes: z.string().trim().max(2000).optional(),
})

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withRole(['ADMIN'], async (user) => {
    const { id } = await params
    const body = await parseBody(request, bodySchema)

    const verificationRequest = await db.verificationRequest.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        status: true,
        targetRole: true,
        requestor: { select: { name: true, email: true } },
      },
    })
    if (!verificationRequest) {
      return fail('Verification request not found', 404, 'NOT_FOUND')
    }

    const updateData: {
      status: string
      reviewedAt: Date
      reviewedById: string
      notes?: string
    } = {
      status: body.status,
      reviewedAt: new Date(),
      reviewedById: user.id,
    }
    if (body.notes !== undefined) {
      updateData.notes = body.notes
    }

    await db.verificationRequest.update({
      where: { id },
      data: updateData,
    })

    const profile = await db.lawyerProfile.findUnique({
      where: { userId: verificationRequest.userId },
      select: { id: true },
    })

    if (body.status === 'APPROVED' && profile) {
      await db.lawyerProfile.update({
        where: { id: profile.id },
        data: { verificationStatus: 'VERIFIED', verifiedAt: new Date() },
      })
      await db.professionalCredential.updateMany({
        where: { lawyerProfileId: profile.id },
        data: {
          verificationStatus: 'VERIFIED',
          verifiedAt: new Date(),
          verifiedById: user.id,
        },
      })
    }

    if (body.status === 'REJECTED' && profile) {
      await db.lawyerProfile.update({
        where: { id: profile.id },
        data: { verificationStatus: 'REJECTED' },
      })
    }

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'ADMIN_VERIFICATION_REVIEWED',
      entity: 'VerificationRequest',
      entityId: id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: {
        from: verificationRequest.status,
        to: body.status,
        requestorEmail: verificationRequest.requestor.email,
        notes: body.notes ?? null,
      },
    })

    if (body.status === 'APPROVED' || body.status === 'REJECTED') {
      const approved = body.status === 'APPROVED'
      await notify({
        userId: verificationRequest.userId,
        type: approved ? 'VERIFICATION_APPROVED' : 'VERIFICATION_REJECTED',
        title: approved ? 'Lawyer verification approved' : 'Lawyer verification rejected',
        body: approved
          ? 'Your lawyer verification was approved. Your public profile now carries the verified seal.'
          : `Your lawyer verification request was not approved.${body.notes ? ` Reviewer note: ${body.notes}` : ''}`,
        link: '/dashboard/profile',
      })
    }

    return ok({ id, status: body.status })
  })
}
