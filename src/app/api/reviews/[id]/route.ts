import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { ok, fail, withUser, parseBody, handleApiError, clientMeta } from '@/lib/api'
import { db } from '@/lib/db'
import { audit } from '@/lib/audit'
import { recomputeLawyerRating } from '@/components/network/directory-data'

export const dynamic = 'force-dynamic'

const lawyerPatchSchema = z.object({
  response: z.string().trim().min(2, 'Response must be at least 2 characters').max(1000),
})

const clientPatchSchema = z.object({
  rating: z.number().int().min(1).max(5).optional(),
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120).optional(),
  body: z.string().trim().min(10, 'Review must be at least 10 characters').max(2000).optional(),
})

// Lawyers respond to PUBLISHED reviews. Clients edit their own PENDING
// (unmoderated) reviews. Publishing and hiding is admin moderation and
// lives in the admin module.
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withUser(async (user) => {
    try {
      const { id } = await params
      const review = await db.review.findUnique({
        where: { id },
        select: {
          id: true,
          lawyerId: true,
          clientId: true,
          status: true,
          rating: true,
          title: true,
          body: true,
          response: true,
        },
      })

      if (!review) return fail('Review not found', 404, 'NOT_FOUND')

      const isLawyer = review.lawyerId === user.id
      const isClient = review.clientId === user.id
      if (!isLawyer && !isClient) {
        return fail('You do not have access to this review', 403, 'FORBIDDEN')
      }

      if (isLawyer) {
        if (review.status !== 'PUBLISHED') {
          return fail(
            'Responses can only be added once the review is published',
            409,
            'INVALID_TRANSITION'
          )
        }
        const body = await parseBody(request, lawyerPatchSchema)
        const updated = await db.review.update({
          where: { id: review.id },
          data: { response: body.response, respondedAt: new Date() },
          select: {
            id: true,
            lawyerId: true,
            clientId: true,
            rating: true,
            title: true,
            body: true,
            status: true,
            response: true,
            respondedAt: true,
            createdAt: true,
          },
        })
        const meta = clientMeta(request)
        await audit({
          actorId: user.id,
          actorEmail: user.email,
          action: 'REVIEW_RESPONSE_ADDED',
          entity: 'Review',
          entityId: review.id,
          ip: meta.ip,
          userAgent: meta.userAgent,
        })
        return ok(updated)
      }

      // Client path: edit own PENDING review only. Published reviews are
      // immutable for authors; hidden reviews are admin-managed.
      if (review.status !== 'PENDING') {
        return fail(
          'Only reviews awaiting moderation can be edited',
          409,
          'INVALID_TRANSITION'
        )
      }
      const body = await parseBody(request, clientPatchSchema)
      if (body.rating === undefined && body.title === undefined && body.body === undefined) {
        return fail('Provide rating, title or body to edit', 400, 'BAD_REQUEST')
      }
      const updated = await db.review.update({
        where: { id: review.id },
        data: {
          ...(body.rating !== undefined ? { rating: body.rating } : {}),
          ...(body.title !== undefined ? { title: body.title } : {}),
          ...(body.body !== undefined ? { body: body.body } : {}),
        },
        select: {
          id: true,
          lawyerId: true,
          clientId: true,
          rating: true,
          title: true,
          body: true,
          status: true,
          response: true,
          respondedAt: true,
          createdAt: true,
        },
      })
      const meta = clientMeta(request)
      await audit({
        actorId: user.id,
        actorEmail: user.email,
        action: 'REVIEW_EDITED',
        entity: 'Review',
        entityId: review.id,
        ip: meta.ip,
        userAgent: meta.userAgent,
        metadata: { status: review.status },
      })
      return ok(updated)
    } catch (error) {
      return handleApiError(error)
    }
  })
}

// A client may delete their own review while it is still PENDING.
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withUser(async (user) => {
    try {
      const { id } = await params
      const review = await db.review.findUnique({
        where: { id },
        select: { id: true, clientId: true, lawyerId: true, status: true },
      })

      if (!review) return fail('Review not found', 404, 'NOT_FOUND')

      if (review.clientId !== user.id) {
        return fail('You can only delete your own review', 403, 'FORBIDDEN')
      }
      if (review.status !== 'PENDING') {
        return fail(
          'Only reviews awaiting moderation can be deleted',
          409,
          'INVALID_TRANSITION'
        )
      }

      await db.review.delete({ where: { id: review.id } })

      const meta = clientMeta(request)
      await audit({
        actorId: user.id,
        actorEmail: user.email,
        action: 'REVIEW_DELETED',
        entity: 'Review',
        entityId: review.id,
        ip: meta.ip,
        userAgent: meta.userAgent,
        metadata: { lawyerId: review.lawyerId },
      })

      await recomputeLawyerRating(review.lawyerId)

      return ok({ deleted: true, id: review.id })
    } catch (error) {
      return handleApiError(error)
    }
  })
}
