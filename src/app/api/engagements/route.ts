import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { ok, fail, withRole, parseBody, handleApiError, clientMeta } from '@/lib/api'
import { db } from '@/lib/db'
import { audit } from '@/lib/audit'
import { notify } from '@/lib/notifications'
import { VERIFICATION_STATUS, ENGAGEMENT_STATUS, CONSULTATION_STATUS } from '@/lib/constants'

export const dynamic = 'force-dynamic'

const FEE_TYPES = ['HOURLY', 'FIXED', 'RETAINER', 'PRO_BONO'] as const

const createSchema = z.object({
  lawyerId: z.string().min(1).optional(),
  clientId: z.string().min(1).optional(),
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(160),
  terms: z.string().max(4000).optional(),
  feeType: z.enum(FEE_TYPES),
  feeAmount: z.number().min(0, 'feeAmount must be zero or positive'),
  matterId: z.string().min(1).optional(),
})

// CLIENT raises hiring proposals to VERIFIED lawyers. LAWYER raises
// proposals to clients they have consulted with. Every proposal starts
// as PROPOSED and the proposer is recorded in the audit trail, which the
// PATCH endpoint later uses to enforce counterparty transitions.
export async function POST(request: NextRequest) {
  return withRole(['CLIENT', 'LAWYER', 'FIRM_ADMIN'], async (user) => {
    try {
      const body = await parseBody(request, createSchema)
      const isClient = user.role === 'CLIENT'

      if (isClient && !body.lawyerId) {
        return fail('lawyerId is required', 422, 'VALIDATION_ERROR')
      }
      if (!isClient && !body.clientId) {
        return fail('clientId is required', 422, 'VALIDATION_ERROR')
      }

      const lawyerId = isClient ? body.lawyerId! : user.id
      const clientId = isClient ? user.id : body.clientId!

      if (!isClient && clientId === user.id) {
        return fail('You cannot send an engagement proposal to yourself', 400, 'BAD_REQUEST')
      }

      let currency = 'PKR'
      let lawyerName = ''
      let clientName = ''

      if (isClient) {
        const profile = await db.lawyerProfile.findUnique({
          where: { userId: lawyerId },
          select: {
            currency: true,
            verificationStatus: true,
            acceptingClients: true,
            user: { select: { name: true, status: true } },
          },
        })
        if (!profile || profile.user.status !== 'ACTIVE') {
          return fail('Lawyer not found', 404, 'NOT_FOUND')
        }
        if (profile.verificationStatus !== VERIFICATION_STATUS.VERIFIED) {
          return fail('Only bar-verified lawyers can be hired through Kala Network', 400, 'LAWYER_NOT_VERIFIED')
        }
        if (!profile.acceptingClients) {
          return fail('This lawyer is not accepting new clients right now', 400, 'NOT_ACCEPTING')
        }
        currency = profile.currency
        lawyerName = profile.user.name
        clientName = user.name
      } else {
        // Lawyers may only propose to clients they have consulted with.
        const consulted = await db.consultation.findFirst({
          where: {
            clientId,
            lawyerId: user.id,
            status: {
              in: [
                CONSULTATION_STATUS.REQUESTED,
                CONSULTATION_STATUS.ACCEPTED,
                CONSULTATION_STATUS.COMPLETED,
              ],
            },
          },
          select: { id: true },
        })
        if (!consulted) {
          return fail(
            'You can only send engagement proposals to clients you have consulted with',
            403,
            'FORBIDDEN'
          )
        }
        const profile = await db.lawyerProfile.findUnique({
          where: { userId: user.id },
          select: { currency: true },
        })
        currency = profile?.currency ?? 'PKR'
        const client = await db.user.findUnique({
          where: { id: clientId },
          select: { name: true, status: true },
        })
        if (!client || client.status !== 'ACTIVE') {
          return fail('Client not found', 404, 'NOT_FOUND')
        }
        lawyerName = user.name
        clientName = client.name
      }

      if (body.matterId) {
        const matter = await db.matter.findUnique({
          where: { id: body.matterId },
          select: { id: true, clientId: true, lawyerId: true },
        })
        const related = matter && matter.clientId === clientId && (!matter.lawyerId || matter.lawyerId === lawyerId)
        if (!matter || !related) {
          return fail('The selected matter is not linked to both parties', 400, 'BAD_REQUEST')
        }
      }

      const engagement = await db.engagement.create({
        data: {
          clientId,
          lawyerId,
          matterId: body.matterId ?? null,
          title: body.title.trim(),
          terms: body.terms?.trim() || null,
          feeType: body.feeType,
          feeAmount: body.feeAmount,
          currency,
          status: ENGAGEMENT_STATUS.PROPOSED,
        },
        select: {
          id: true,
          title: true,
          terms: true,
          feeType: true,
          feeAmount: true,
          currency: true,
          status: true,
          matterId: true,
          createdAt: true,
        },
      })

      const meta = clientMeta(request)
      await audit({
        actorId: user.id,
        actorEmail: user.email,
        action: 'ENGAGEMENT_CREATE',
        entity: 'Engagement',
        entityId: engagement.id,
        ip: meta.ip,
        userAgent: meta.userAgent,
        metadata: {
          proposerId: user.id,
          proposerRole: user.role,
          clientId,
          lawyerId,
          feeType: body.feeType,
        },
      })

      await notify({
        userId: isClient ? lawyerId : clientId,
        type: 'ENGAGEMENT_PROPOSED',
        title: 'New engagement proposal',
        body: `${user.name} sent an engagement proposal "${engagement.title}" (${body.feeType.toLowerCase()} fee ${body.feeAmount.toLocaleString('en-PK')} ${currency}).`,
        link: '/dashboard/consultations',
      })

      return ok(
        {
          ...engagement,
          clientId,
          lawyerId,
          clientName,
          lawyerName,
          counterpartyName: isClient ? lawyerName : clientName,
        },
        201
      )
    } catch (error) {
      return handleApiError(error)
    }
  })
}

// Both sides see their engagements with counterparty names.
export async function GET(request: NextRequest) {
  return withRole(['CLIENT', 'LAWYER', 'FIRM_ADMIN'], async (user) => {
    try {
      const status = request.nextUrl.searchParams.get('status') ?? ''
      const rows = await db.engagement.findMany({
        where: {
          OR: [{ clientId: user.id }, { lawyerId: user.id }],
          ...(status ? { status } : {}),
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
        select: {
          id: true,
          title: true,
          terms: true,
          feeType: true,
          feeAmount: true,
          currency: true,
          status: true,
          matterId: true,
          startedAt: true,
          endedAt: true,
          createdAt: true,
          clientId: true,
          lawyerId: true,
          client: { select: { name: true } },
          lawyer: { select: { name: true } },
          matter: { select: { id: true, reference: true, title: true, status: true } },
        },
      })

      // Resolve the proposer of each engagement from the audit trail so
      // the UI can tell both parties who raised the proposal.
      const engagementIds = rows.map((row) => row.id)
      const createEntries = engagementIds.length
        ? await db.auditLog.findMany({
            where: {
              entity: 'Engagement',
              action: 'ENGAGEMENT_CREATE',
              entityId: { in: engagementIds },
            },
            orderBy: { createdAt: 'desc' },
            select: { entityId: true, metadata: true },
          })
        : []
      const proposerByEngagement = new Map<string, string>()
      for (const entry of createEntries) {
        if (!entry.entityId || proposerByEngagement.has(entry.entityId)) continue
        try {
          const parsed = entry.metadata
            ? (JSON.parse(entry.metadata) as { proposerId?: string })
            : null
          if (parsed?.proposerId) proposerByEngagement.set(entry.entityId, parsed.proposerId)
        } catch {
          // Malformed metadata: leave this engagement without a proposer.
        }
      }

      const items = rows.map((row) => {
        const isClientSide = row.clientId === user.id
        return {
          id: row.id,
          title: row.title,
          terms: row.terms,
          feeType: row.feeType,
          feeAmount: row.feeAmount,
          currency: row.currency,
          status: row.status,
          matterId: row.matterId,
          matter: row.matter,
          startedAt: row.startedAt,
          endedAt: row.endedAt,
          createdAt: row.createdAt,
          clientId: row.clientId,
          lawyerId: row.lawyerId,
          clientName: row.client.name,
          lawyerName: row.lawyer.name,
          counterpartyName: isClientSide ? row.lawyer.name : row.client.name,
          proposerId: proposerByEngagement.get(row.id) ?? null,
          proposedByMe: (proposerByEngagement.get(row.id) ?? null) === user.id,
        }
      })

      return ok({ items })
    } catch (error) {
      return handleApiError(error)
    }
  })
}
