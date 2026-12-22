import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { ok, fail, withRole, parseBody, handleApiError, clientMeta } from '@/lib/api'
import { db } from '@/lib/db'
import { audit } from '@/lib/audit'
import { notify } from '@/lib/notifications'
import { VERIFICATION_STATUS, CONSULTATION_STATUS } from '@/lib/constants'
import { CONSULTATION_STATUSES } from '@/components/network/practice-areas'

export const dynamic = 'force-dynamic'

const MODES = ['VIDEO', 'PHONE', 'IN_PERSON'] as const

const createSchema = z.object({
  lawyerId: z.string().min(1, 'lawyerId is required'),
  topic: z.string().trim().min(3, 'Topic must be at least 3 characters').max(160),
  description: z.string().max(4000).optional(),
  preferredDate: z.string().min(1, 'preferredDate is required'),
  mode: z.enum(MODES),
})

// CLIENT books a consultation. LAWYER accounts cannot book consultations
// through this endpoint by design: lawyers receive requests instead.
export async function POST(request: NextRequest) {
  return withRole(['CLIENT'], async (user) => {
    try {
      const body = await parseBody(request, createSchema)

      const preferred = new Date(body.preferredDate)
      if (Number.isNaN(preferred.getTime())) {
        return fail('preferredDate must be a valid ISO date and time', 422, 'VALIDATION_ERROR')
      }
      if (preferred.getTime() <= Date.now()) {
        return fail('Preferred date must be in the future', 422, 'VALIDATION_ERROR')
      }

      const profile = await db.lawyerProfile.findUnique({
        where: { userId: body.lawyerId },
        select: {
          id: true,
          consultationFee: true,
          currency: true,
          acceptConsultations: true,
          verificationStatus: true,
          user: {
            select: { name: true, status: true },
          },
        },
      })

      if (!profile || profile.user.status !== 'ACTIVE') {
        return fail('Lawyer not found', 404, 'NOT_FOUND')
      }
      if (profile.verificationStatus !== VERIFICATION_STATUS.VERIFIED) {
        return fail('Only bar-verified lawyers can be booked for consultations', 400, 'LAWYER_NOT_VERIFIED')
      }
      if (!profile.acceptConsultations) {
        return fail('This lawyer is not accepting consultation requests right now', 400, 'NOT_ACCEPTING')
      }

      const consultation = await db.consultation.create({
        data: {
          clientId: user.id,
          lawyerId: body.lawyerId,
          topic: body.topic.trim(),
          description: body.description?.trim() || null,
          preferredDate: preferred,
          mode: body.mode,
          status: CONSULTATION_STATUS.REQUESTED,
          fee: profile.consultationFee,
          currency: profile.currency,
        },
        select: {
          id: true,
          topic: true,
          description: true,
          preferredDate: true,
          mode: true,
          status: true,
          fee: true,
          currency: true,
          createdAt: true,
        },
      })

      const meta = clientMeta(request)
      await audit({
        actorId: user.id,
        actorEmail: user.email,
        action: 'CONSULTATION_REQUESTED',
        entity: 'Consultation',
        entityId: consultation.id,
        ip: meta.ip,
        userAgent: meta.userAgent,
        metadata: { lawyerId: body.lawyerId, mode: body.mode, fee: profile.consultationFee },
      })

      await notify({
        userId: body.lawyerId,
        type: 'CONSULTATION_REQUESTED',
        title: 'New consultation request',
        body: `${user.name} requested a ${
          body.mode === 'VIDEO' ? 'video' : body.mode === 'PHONE' ? 'phone' : 'in person'
        } consultation on "${consultation.topic}".`,
        link: '/dashboard/consultations',
      })

      return ok(
        {
          ...consultation,
          lawyerId: body.lawyerId,
          lawyerName: profile.user.name,
        },
        201
      )
    } catch (error) {
      return handleApiError(error)
    }
  })
}

// CLIENT sees own requests, LAWYER sees incoming requests. ?status= filters
// by a canonical consultation status.
export async function GET(request: NextRequest) {
  return withRole(['CLIENT', 'LAWYER', 'FIRM_ADMIN'], async (user) => {
    try {
      const status = request.nextUrl.searchParams.get('status') ?? ''
      if (status && !CONSULTATION_STATUSES.includes(status as (typeof CONSULTATION_STATUSES)[number])) {
        return fail(
          `Unknown status filter. Expected one of: ${CONSULTATION_STATUSES.join(', ')}`,
          400,
          'BAD_REQUEST'
        )
      }

      const isClient = user.role === 'CLIENT'
      const where = {
        ...(isClient ? { clientId: user.id } : { lawyerId: user.id }),
        ...(status ? { status } : {}),
      }

      const rows = await db.consultation.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: 100,
        select: {
          id: true,
          topic: true,
          description: true,
          preferredDate: true,
          mode: true,
          status: true,
          fee: true,
          currency: true,
          responseNotes: true,
          respondedAt: true,
          completedAt: true,
          createdAt: true,
          clientId: true,
          lawyerId: true,
          client: { select: { name: true } },
          lawyer: { select: { name: true } },
        },
      })

      const items = rows.map((row) => ({
        id: row.id,
        topic: row.topic,
        description: row.description,
        preferredDate: row.preferredDate,
        mode: row.mode,
        status: row.status,
        fee: row.fee,
        currency: row.currency,
        responseNotes: row.responseNotes,
        respondedAt: row.respondedAt,
        completedAt: row.completedAt,
        createdAt: row.createdAt,
        clientId: row.clientId,
        lawyerId: row.lawyerId,
        clientName: row.client.name,
        lawyerName: row.lawyer.name,
        counterpartyName: isClient ? row.lawyer.name : row.client.name,
      }))

      return ok({ items, role: isClient ? 'CLIENT' : 'LAWYER' })
    } catch (error) {
      return handleApiError(error)
    }
  })
}
