import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { ok, fail, withRole, withUser, parseBody, handleApiError, clientMeta } from '@/lib/api'
import { db } from '@/lib/db'
import { audit } from '@/lib/audit'
import { ENGAGEMENT_STATUS, CONSULTATION_STATUS } from '@/lib/constants'
import { firstNameOf } from '@/components/network/format-helpers'
import { recomputeLawyerRating } from '@/components/network/directory-data'

export const dynamic = 'force-dynamic'

const REVIEW_PAGE_SIZE = 10

const createSchema = z.object({
  lawyerId: z.string().min(1, 'lawyerId is required'),
  matterId: z.string().min(1).optional(),
  rating: z.number().int().min(1, 'Rating must be between 1 and 5').max(5, 'Rating must be between 1 and 5'),
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120),
  body: z.string().trim().min(10, 'Review must be at least 10 characters').max(2000),
})

// CLIENT submits a review. Moderation gate: at least one COMPLETED
// consultation or a COMPLETED/ACTIVE/TERMINATED engagement with the lawyer.
// Reviews start PENDING until the platform team publishes them.
export async function POST(request: NextRequest) {
  return withRole(['CLIENT'], async (user) => {
    try {
      const body = await parseBody(request, createSchema)

      const lawyer = await db.user.findUnique({
        where: { id: body.lawyerId },
        select: { id: true, name: true, role: true, status: true },
      })
      if (!lawyer || (lawyer.role !== 'LAWYER' && lawyer.role !== 'FIRM_ADMIN')) {
        return fail('Lawyer not found', 404, 'NOT_FOUND')
      }

      const [completedConsultation, qualifyingEngagement, existing] = await Promise.all([
        db.consultation.findFirst({
          where: {
            clientId: user.id,
            lawyerId: body.lawyerId,
            status: CONSULTATION_STATUS.COMPLETED,
          },
          select: { id: true },
        }),
        db.engagement.findFirst({
          where: {
            clientId: user.id,
            lawyerId: body.lawyerId,
            status: {
              in: [
                ENGAGEMENT_STATUS.COMPLETED,
                ENGAGEMENT_STATUS.ACTIVE,
                ENGAGEMENT_STATUS.TERMINATED,
              ],
            },
          },
          select: { id: true },
        }),
        db.review.findFirst({
          where: { clientId: user.id, lawyerId: body.lawyerId },
          select: { id: true },
        }),
      ])

      if (!completedConsultation && !qualifyingEngagement) {
        return fail(
          'You can review a lawyer after a completed consultation or an engagement with them',
          403,
          'NO_QUALIFYING_RELATIONSHIP'
        )
      }
      if (existing) {
        return fail('You have already reviewed this lawyer', 409, 'REVIEW_EXISTS')
      }

      if (body.matterId) {
        const matter = await db.matter.findUnique({
          where: { id: body.matterId },
          select: { id: true, clientId: true, lawyerId: true },
        })
        const valid = matter && matter.clientId === user.id && (!matter.lawyerId || matter.lawyerId === body.lawyerId)
        if (!matter || !valid) {
          return fail('The selected matter is not linked to this lawyer', 400, 'BAD_REQUEST')
        }
      }

      const review = await db.review.create({
        data: {
          lawyerId: body.lawyerId,
          clientId: user.id,
          matterId: body.matterId ?? null,
          rating: body.rating,
          title: body.title.trim(),
          body: body.body.trim(),
          status: 'PENDING',
        },
        select: {
          id: true,
          lawyerId: true,
          clientId: true,
          matterId: true,
          rating: true,
          title: true,
          body: true,
          status: true,
          createdAt: true,
        },
      })

      const meta = clientMeta(request)
      await audit({
        actorId: user.id,
        actorEmail: user.email,
        action: 'REVIEW_SUBMITTED',
        entity: 'Review',
        entityId: review.id,
        ip: meta.ip,
        userAgent: meta.userAgent,
        metadata: { lawyerId: body.lawyerId, rating: body.rating, status: review.status },
      })

      await recomputeLawyerRating(body.lawyerId)

      return ok(review, 201)
    } catch (error) {
      return handleApiError(error)
    }
  })
}

// Public: PUBLISHED reviews only. The lawyer themselves can pass
// ?mine=true to also see their PENDING reviews awaiting moderation.
export async function GET(request: NextRequest) {
  return withUser(async (user) => {
    try {
      const sp = request.nextUrl.searchParams
      const lawyerId = (sp.get('lawyerId') ?? '').trim()
      if (!lawyerId) return fail('lawyerId query parameter is required', 400, 'BAD_REQUEST')
      const page = Math.max(1, Number.parseInt(sp.get('page') ?? '1', 10) || 1)
      const mine = sp.get('mine') === 'true'

      const isSelf = user.id === lawyerId
      const statusFilter = mine && isSelf ? ['PUBLISHED', 'PENDING'] : ['PUBLISHED']

      const where = { lawyerId, status: { in: statusFilter } }
      const [rows, total] = await Promise.all([
        db.review.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip: (page - 1) * REVIEW_PAGE_SIZE,
          take: REVIEW_PAGE_SIZE,
          select: {
            id: true,
            rating: true,
            title: true,
            body: true,
            status: true,
            response: true,
            respondedAt: true,
            createdAt: true,
            client: { select: { name: true } },
          },
        }),
        db.review.count({ where }),
      ])

      const items = rows.map((row) => ({
        id: row.id,
        rating: row.rating,
        title: row.title,
        body: row.body,
        status: row.status,
        response: row.response,
        respondedAt: row.respondedAt,
        createdAt: row.createdAt,
        clientFirstName: firstNameOf(row.client.name),
      }))

      return ok({
        items,
        total,
        page,
        pageSize: REVIEW_PAGE_SIZE,
        pageCount: Math.max(1, Math.ceil(total / REVIEW_PAGE_SIZE)),
        includesPending: Boolean(mine && isSelf),
      })
    } catch (error) {
      return handleApiError(error)
    }
  })
}
