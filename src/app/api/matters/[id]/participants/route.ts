// GET    /api/matters/[id]/participants           List participants.
// POST   /api/matters/[id]/participants           Add a participant (lead lawyer only).
// DELETE /api/matters/[id]/participants?userId=   Remove a participant (lead lawyer only).

import { db } from '@/lib/db'
import { ok, fail, withUser, parseBody } from '@/lib/api'
import {
  getMatterForUser,
  createParticipantSchema,
  auditMutation,
  isMatterMember,
  isLeadLawyer,
} from '../../_lib/matter-shared'

type RouteContext = { params: Promise<{ id: string }> }

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params
  return withUser(async (user) => {
    const matter = await getMatterForUser(id, user.id)
    if (!matter) {
      return fail('Matter not found', 404, 'NOT_FOUND')
    }
    if (!isMatterMember(matter, user.id)) {
      return fail('Matter not found', 404, 'NOT_FOUND')
    }

    const participants = await db.matterParticipant.findMany({
      where: { matterId: matter.id },
      orderBy: { addedAt: 'asc' },
      include: { user: { select: { id: true, name: true, email: true, role: true } } },
    })

    return ok({
      items: participants.map((participant) => ({
        id: participant.id,
        userId: participant.userId,
        role: participant.role,
        addedAt: participant.addedAt.toISOString(),
        user: participant.user,
      })),
    })
  })
}

export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params
  return withUser(async (user) => {
    const matter = await getMatterForUser(id, user.id)
    if (!matter) {
      return fail('Matter not found', 404, 'NOT_FOUND')
    }

    if (!isLeadLawyer(matter, user.id)) {
      return fail('Only the lead lawyer can manage participants', 403, 'FORBIDDEN')
    }

    const body = await parseBody(request, createParticipantSchema)

    const targetUser = await db.user.findUnique({
      where: { id: body.userId },
      select: { id: true, name: true, email: true, role: true },
    })
    if (!targetUser) {
      return fail('User not found', 422, 'VALIDATION_ERROR')
    }

    const existing = await db.matterParticipant.findUnique({
      where: { matterId_userId: { matterId: matter.id, userId: body.userId } },
      select: { id: true },
    })
    if (existing) {
      return fail('This user is already a participant of the matter', 409, 'ALREADY_PARTICIPANT')
    }

    const participant = await db.matterParticipant.create({
      data: {
        matterId: matter.id,
        userId: body.userId,
        role: body.role,
        addedById: user.id,
      },
      include: { user: { select: { id: true, name: true, email: true, role: true } } },
    })

    await auditMutation(request, user, 'PARTICIPANT_ADD', 'MatterParticipant', participant.id, {
      matterId: matter.id,
      reference: matter.reference,
      addedUserId: body.userId,
      role: body.role,
    })

    return ok(
      {
        participant: {
          id: participant.id,
          userId: participant.userId,
          role: participant.role,
          addedAt: participant.addedAt.toISOString(),
          user: participant.user,
        },
      },
      201
    )
  })
}

export async function DELETE(request: Request, context: RouteContext) {
  const { id } = await context.params
  return withUser(async (user) => {
    const matter = await getMatterForUser(id, user.id)
    if (!matter) {
      return fail('Matter not found', 404, 'NOT_FOUND')
    }

    if (!isLeadLawyer(matter, user.id)) {
      return fail('Only the lead lawyer can manage participants', 403, 'FORBIDDEN')
    }

    const url = new URL(request.url)
    const userId = url.searchParams.get('userId')
    if (!userId) {
      return fail('userId query parameter is required', 422, 'VALIDATION_ERROR')
    }

    const removed = await db.matterParticipant.deleteMany({
      where: { matterId: matter.id, userId },
    })
    if (removed.count === 0) {
      return fail('Participant not found', 404, 'NOT_FOUND')
    }

    await auditMutation(request, user, 'PARTICIPANT_REMOVE', 'MatterParticipant', matter.id, {
      matterId: matter.id,
      reference: matter.reference,
      removedUserId: userId,
    })

    return ok({ removed: removed.count })
  })
}
