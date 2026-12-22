import { NextRequest } from 'next/server'
import { z } from 'zod'
import { fail, ok, parseBody, withRole, clientMeta } from '@/lib/api'
import { db } from '@/lib/db'
import { audit } from '@/lib/audit'

const bodySchema = z.object({
  status: z.enum(['PUBLISHED', 'HIDDEN']),
  response: z.string().trim().max(2000).optional(),
})

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withRole(['ADMIN'], async (user) => {
    const { id } = await params
    const body = await parseBody(request, bodySchema)

    const review = await db.review.findUnique({ where: { id } })
    if (!review) {
      return fail('Review not found', 404, 'NOT_FOUND')
    }

    const data: {
      status: string
      response?: string
      respondedAt?: Date
    } = { status: body.status }

    if (body.response !== undefined && body.response.length > 0) {
      data.response = body.response
      data.respondedAt = new Date()
    }

    const updated = await db.review.update({
      where: { id },
      data,
      include: {
        lawyer: { select: { id: true, name: true, email: true } },
        client: { select: { id: true, name: true, email: true } },
        matter: { select: { id: true, reference: true, title: true } },
      },
    })

    // On publish, recompute the lawyer rating from published reviews only.
    if (body.status === 'PUBLISHED') {
      const aggregate = await db.review.aggregate({
        where: { lawyerId: review.lawyerId, status: 'PUBLISHED' },
        _avg: { rating: true },
        _count: { _all: true },
      })
      const ratingAvg = Math.round((aggregate._avg.rating ?? 0) * 10) / 10
      await db.lawyerProfile.updateMany({
        where: { userId: review.lawyerId },
        data: {
          ratingAvg,
          ratingCount: aggregate._count._all,
        },
      })
    }

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'ADMIN_REVIEW_MODERATED',
      entity: 'Review',
      entityId: id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: {
        from: review.status,
        to: body.status,
        lawyerEmail: updated.lawyer.email,
        responseSaved: body.response !== undefined && body.response.length > 0,
      },
    })

    return ok({ review: updated })
  })
}
