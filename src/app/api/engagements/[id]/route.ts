import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { ok, fail, withUser, parseBody, handleApiError, clientMeta } from '@/lib/api'
import { db } from '@/lib/db'
import { audit } from '@/lib/audit'
import { notify } from '@/lib/notifications'
import { referenceNumber } from '@/lib/ids'
import { ENGAGEMENT_STATUS, MATTER_STATUS } from '@/lib/constants'
import { findEngagementProposerId } from '@/components/network/directory-data'

export const dynamic = 'force-dynamic'

const patchSchema = z.object({
  status: z.enum(['ACCEPTED', 'DECLINED', 'ACTIVE', 'COMPLETED', 'TERMINATED']),
  note: z.string().max(1000).optional(),
})

// Explicit transition table for engagement status. DECLINED is stored as a
// plain string per the module contract; the shared constant map above does
// not include it, so it is kept literal here.
const TRANSITIONS: Record<string, string[]> = {
  [ENGAGEMENT_STATUS.PROPOSED]: [
    ENGAGEMENT_STATUS.ACCEPTED,
    'DECLINED',
    ENGAGEMENT_STATUS.TERMINATED,
  ],
  [ENGAGEMENT_STATUS.ACCEPTED]: [ENGAGEMENT_STATUS.ACTIVE, ENGAGEMENT_STATUS.TERMINATED],
  [ENGAGEMENT_STATUS.ACTIVE]: [ENGAGEMENT_STATUS.COMPLETED, ENGAGEMENT_STATUS.TERMINATED],
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withUser(async (user) => {
    try {
      const { id } = await params
      const body = await parseBody(request, patchSchema)

      const engagement = await db.engagement.findUnique({
        where: { id },
        select: {
          id: true,
          clientId: true,
          lawyerId: true,
          matterId: true,
          title: true,
          status: true,
          startedAt: true,
        },
      })

      if (!engagement) return fail('Engagement not found', 404, 'NOT_FOUND')

      const isClient = engagement.clientId === user.id
      const isLawyer = engagement.lawyerId === user.id
      if (!isClient && !isLawyer) {
        return fail('You do not have access to this engagement', 403, 'FORBIDDEN')
      }

      const current = engagement.status
      const next = body.status
      const allowed = TRANSITIONS[current] ?? []

      if (!allowed.includes(next)) {
        return fail(
          `An engagement cannot move from ${current} to ${next}`,
          409,
          'INVALID_TRANSITION'
        )
      }

      // Counterparty enforcement for the proposal round: whoever raised the
      // proposal cannot also accept or decline it. The proposer is recorded
      // in the ENGAGEMENT_CREATE audit entry by POST /api/engagements.
      if (current === ENGAGEMENT_STATUS.PROPOSED && (next === ENGAGEMENT_STATUS.ACCEPTED || next === 'DECLINED')) {
        const proposerId = await findEngagementProposerId(engagement.id)
        if (proposerId && proposerId === user.id) {
          return fail(
            'The party who raised the proposal cannot accept or decline it. Waiting on the counterparty.',
            403,
            'FORBIDDEN'
          )
        }
      }

      const data: {
        status: string
        matterId?: string
        startedAt?: Date
        endedAt?: Date
      } = { status: next }

      let createdMatterId: string | null = null

      // On acceptance, resolve the matter: keep a validated linked matter or
      // auto-create an INTAKE matter owned by the two parties.
      if (next === ENGAGEMENT_STATUS.ACCEPTED) {
        if (engagement.matterId) {
          const matter = await db.matter.findUnique({
            where: { id: engagement.matterId },
            select: { id: true, clientId: true, lawyerId: true },
          })
          const valid =
            matter &&
            matter.clientId === engagement.clientId &&
            (!matter.lawyerId || matter.lawyerId === engagement.lawyerId)
          if (!matter || !valid) {
            return fail(
              'The linked matter does not match the engagement parties',
              400,
              'BAD_REQUEST'
            )
          }
        } else {
          const matter = await db.matter.create({
            data: {
              reference: referenceNumber('KC'),
              clientId: engagement.clientId,
              lawyerId: engagement.lawyerId,
              title: engagement.title,
              status: MATTER_STATUS.INTAKE,
              createdById: user.id,
            },
            select: { id: true, reference: true },
          })
          data.matterId = matter.id
          createdMatterId = matter.id
        }
      }

      if (next === ENGAGEMENT_STATUS.ACTIVE && !engagement.startedAt) {
        data.startedAt = new Date()
      }
      if (next === ENGAGEMENT_STATUS.COMPLETED) {
        data.endedAt = new Date()
      }

      const updated = await db.engagement.update({
        where: { id: engagement.id },
        data,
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
        },
      })

      const meta = clientMeta(request)
      await audit({
        actorId: user.id,
        actorEmail: user.email,
        action: 'ENGAGEMENT_UPDATED',
        entity: 'Engagement',
        entityId: engagement.id,
        ip: meta.ip,
        userAgent: meta.userAgent,
        metadata: {
          from: current,
          to: next,
          note: body.note ?? null,
          matterCreated: Boolean(createdMatterId),
          by: isLawyer ? 'LAWYER' : 'CLIENT',
        },
      })

      // Notify the counterparty. The actor never notifies themselves.
      const counterpartyId = isLawyer ? engagement.clientId : engagement.lawyerId
      if (next === ENGAGEMENT_STATUS.ACCEPTED) {
        await notify({
          userId: counterpartyId,
          type: 'ENGAGEMENT_ACCEPTED',
          title: 'Engagement proposal accepted',
          body: createdMatterId
            ? `${user.name} accepted the engagement "${engagement.title}" and a matter workspace was created.`
            : `${user.name} accepted the engagement "${engagement.title}".`,
          link: createdMatterId ? `/dashboard/matters/${createdMatterId}` : '/dashboard/consultations',
        })
      } else if (next === 'DECLINED') {
        await notify({
          userId: counterpartyId,
          type: 'ENGAGEMENT_DECLINED',
          title: 'Engagement proposal declined',
          body: `${user.name} declined the engagement proposal "${engagement.title}".`,
          link: '/dashboard/consultations',
        })
      } else if (next === ENGAGEMENT_STATUS.ACTIVE) {
        await notify({
          userId: counterpartyId,
          type: 'ENGAGEMENT_ACTIVE',
          title: 'Engagement started',
          body: `Work on "${engagement.title}" is now active.`,
          link: engagement.matterId ? `/dashboard/matters/${engagement.matterId}` : '/dashboard/consultations',
        })
      } else if (next === ENGAGEMENT_STATUS.COMPLETED) {
        await notify({
          userId: counterpartyId,
          type: 'ENGAGEMENT_COMPLETED',
          title: 'Engagement completed',
          body: `${user.name} marked the engagement "${engagement.title}" as completed.`,
          link: '/dashboard/consultations',
        })
      } else if (next === ENGAGEMENT_STATUS.TERMINATED) {
        await notify({
          userId: counterpartyId,
          type: 'ENGAGEMENT_TERMINATED',
          title: 'Engagement terminated',
          body: `${user.name} terminated the engagement "${engagement.title}".`,
          link: '/dashboard/consultations',
        })
      }

      return ok({
        ...updated,
        clientName: updated.client.name,
        lawyerName: updated.lawyer.name,
        counterpartyName: isLawyer ? updated.client.name : updated.lawyer.name,
        createdMatterId,
      })
    } catch (error) {
      return handleApiError(error)
    }
  })
}
