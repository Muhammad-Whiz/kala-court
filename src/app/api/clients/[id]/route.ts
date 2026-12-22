import type { NextRequest } from 'next/server'
import { ok, fail, withRole, handleApiError } from '@/lib/api'
import { db } from '@/lib/db'
import { maskEmail } from '@/components/network/format-helpers'

export const dynamic = 'force-dynamic'

// Client detail for the owning lawyer: profile summary, the matters they
// share with this lawyer, and their consultation history. If the caller
// has no relationship with the client, this resolves to 404.
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withRole(['LAWYER', 'FIRM_ADMIN'], async (user) => {
    try {
      const { id } = await params

      const client = await db.user.findUnique({
        where: { id },
        select: {
          id: true,
          name: true,
          email: true,
          city: true,
          country: true,
          role: true,
          status: true,
          clientProfile: {
            select: { nationality: true, kycStatus: true },
          },
        },
      })

      if (!client) return fail('Client not found', 404, 'NOT_FOUND')

      const [sharedMatterCount, consultations, engagements] = await Promise.all([
        db.matter.count({ where: { clientId: id, lawyerId: user.id } }),
        db.consultation.findMany({
          where: { clientId: id, lawyerId: user.id },
          orderBy: { preferredDate: 'desc' },
          take: 50,
          select: {
            id: true,
            topic: true,
            preferredDate: true,
            mode: true,
            status: true,
            fee: true,
            currency: true,
            responseNotes: true,
            createdAt: true,
          },
        }),
        db.engagement.findMany({
          where: { clientId: id, lawyerId: user.id },
          orderBy: { createdAt: 'desc' },
          take: 20,
          select: {
            id: true,
            title: true,
            status: true,
            feeType: true,
            feeAmount: true,
            currency: true,
            matterId: true,
            createdAt: true,
          },
        }),
      ])

      if (sharedMatterCount === 0 && consultations.length === 0 && engagements.length === 0) {
        return fail('Client not found', 404, 'NOT_FOUND')
      }

      const matters = await db.matter.findMany({
        where: { clientId: id, lawyerId: user.id },
        orderBy: { updatedAt: 'desc' },
        select: {
          id: true,
          reference: true,
          title: true,
          status: true,
          priority: true,
          jurisdiction: true,
          openedAt: true,
          updatedAt: true,
        },
      })

      return ok({
        client: {
          id: client.id,
          name: client.name,
          maskedEmail: maskEmail(client.email),
          city: client.city,
          country: client.country,
          nationality: client.clientProfile?.nationality ?? null,
          kycStatus: client.clientProfile?.kycStatus ?? 'UNVERIFIED',
        },
        matters,
        consultations,
        engagements,
      })
    } catch (error) {
      return handleApiError(error)
    }
  })
}
