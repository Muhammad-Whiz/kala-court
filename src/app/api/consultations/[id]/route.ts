import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { ok, fail, withUser, parseBody, handleApiError, clientMeta } from '@/lib/api'
import { db } from '@/lib/db'
import { audit } from '@/lib/audit'
import { notify } from '@/lib/notifications'
import { CONSULTATION_STATUS } from '@/lib/constants'

export const dynamic = 'force-dynamic'

const patchSchema = z.object({
  status: z.enum(['ACCEPTED', 'DECLINED', 'COMPLETED', 'CANCELLED']),
  responseNotes: z.string().max(2000).optional(),
})

// Explicit transition table. Everything not listed here is rejected.
const LAWYER_TRANSITIONS: Record<string, string[]> = {
  [CONSULTATION_STATUS.REQUESTED]: [CONSULTATION_STATUS.ACCEPTED, CONSULTATION_STATUS.DECLINED],
  [CONSULTATION_STATUS.ACCEPTED]: [CONSULTATION_STATUS.COMPLETED],
}

const CLIENT_TRANSITIONS: Record<string, string[]> = {
  [CONSULTATION_STATUS.REQUESTED]: [CONSULTATION_STATUS.CANCELLED],
  [CONSULTATION_STATUS.ACCEPTED]: [CONSULTATION_STATUS.CANCELLED],
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withUser(async (user) => {
    try {
      const { id } = await params
      const body = await parseBody(request, patchSchema)

      const consultation = await db.consultation.findUnique({
        where: { id },
        select: {
          id: true,
          clientId: true,
          lawyerId: true,
          status: true,
          topic: true,
        },
      })

      if (!consultation) return fail('Consultation not found', 404, 'NOT_FOUND')

      const isLawyer = consultation.lawyerId === user.id
      const isClient = consultation.clientId === user.id
      if (!isLawyer && !isClient) {
        return fail('You do not have access to this consultation', 403, 'FORBIDDEN')
      }

      const current = consultation.status
      const next = body.status

      // Lawyer side: accept, decline or complete. Client side: cancel only.
      const allowed = isLawyer
        ? LAWYER_TRANSITIONS[current] ?? []
        : CLIENT_TRANSITIONS[current] ?? []

      if (!allowed.includes(next)) {
        const who = isLawyer ? 'Lawyers' : 'Clients'
        return fail(
          `${who} cannot move a consultation from ${current} to ${next}`,
          409,
          'INVALID_TRANSITION'
        )
      }

      const now = new Date()
      const data: {
        status: string
        responseNotes?: string | null
        respondedAt?: Date
        completedAt?: Date
      } = { status: next }

      if (isLawyer) {
        const notes = body.responseNotes?.trim()
        if (notes) data.responseNotes = notes
        data.respondedAt = now
        if (next === CONSULTATION_STATUS.COMPLETED) data.completedAt = now
      }

      const updated = await db.consultation.update({
        where: { id: consultation.id },
        data,
        select: {
          id: true,
          topic: true,
          status: true,
          preferredDate: true,
          mode: true,
          fee: true,
          currency: true,
          responseNotes: true,
          respondedAt: true,
          completedAt: true,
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
        action: 'CONSULTATION_UPDATED',
        entity: 'Consultation',
        entityId: consultation.id,
        ip: meta.ip,
        userAgent: meta.userAgent,
        metadata: { from: current, to: next, by: isLawyer ? 'LAWYER' : 'CLIENT' },
      })

      // Notify the counterparty about the transition. The actor never
      // receives a notification for their own action.
      const counterpartyId = isLawyer ? consultation.clientId : consultation.lawyerId
      const topic = consultation.topic
      if (next === CONSULTATION_STATUS.ACCEPTED) {
        await notify({
          userId: counterpartyId,
          type: 'CONSULTATION_ACCEPTED',
          title: 'Consultation accepted',
          body: `${user.name} accepted the consultation request on "${topic}".`,
          link: '/dashboard/consultations',
        })
      } else if (next === CONSULTATION_STATUS.DECLINED) {
        await notify({
          userId: counterpartyId,
          type: 'CONSULTATION_DECLINED',
          title: 'Consultation declined',
          body: `${user.name} declined the consultation request on "${topic}".`,
          link: '/dashboard/consultations',
        })
      } else if (next === CONSULTATION_STATUS.COMPLETED) {
        await notify({
          userId: counterpartyId,
          type: 'CONSULTATION_COMPLETED',
          title: 'Consultation completed',
          body: `${user.name} marked the consultation on "${topic}" as completed.`,
          link: '/dashboard/consultations',
        })
      } else if (next === CONSULTATION_STATUS.CANCELLED) {
        await notify({
          userId: counterpartyId,
          type: 'CONSULTATION_CANCELLED',
          title: 'Consultation cancelled',
          body: `${user.name} cancelled the consultation request on "${topic}".`,
          link: '/dashboard/consultations',
        })
      }

      return ok({
        ...updated,
        clientName: updated.client.name,
        lawyerName: updated.lawyer.name,
      })
    } catch (error) {
      return handleApiError(error)
    }
  })
}
