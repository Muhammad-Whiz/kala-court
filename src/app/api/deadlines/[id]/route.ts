// PATCH  /api/deadlines/[id]  Update status (DONE sets completedAt) or due date.
// DELETE /api/deadlines/[id]  Remove a deadline.
// Both require the lead lawyer or the owning client of the parent matter.

import { db } from '@/lib/db'
import { ok, fail, withUser, parseBody } from '@/lib/api'
import {
  getMatterForUser,
  updateDeadlineSchema,
  serializeDeadline,
  auditMutation,
  isCaseManager,
} from '../../matters/_lib/matter-shared'

type RouteContext = { params: Promise<{ id: string }> }

async function loadDeadlineForUser(deadlineId: string, userId: string) {
  const deadline = await db.deadline.findUnique({
    where: { id: deadlineId },
    select: { id: true, matterId: true },
  })
  if (!deadline) return null
  const matter = await getMatterForUser(deadline.matterId, userId)
  if (!matter) return null
  return { deadlineId: deadline.id, matter }
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params
  return withUser(async (user) => {
    const loaded = await loadDeadlineForUser(id, user.id)
    if (!loaded) {
      return fail('Deadline not found', 404, 'NOT_FOUND')
    }
    if (!isCaseManager(loaded.matter, user.id)) {
      return fail(
        'Only the lead lawyer or the owning client can update deadlines',
        403,
        'FORBIDDEN'
      )
    }

    const body = await parseBody(request, updateDeadlineSchema)

    const data: {
      status?: string
      dueDate?: Date
      completedAt?: Date | null
    } = {}
    if (body.status !== undefined) {
      data.status = body.status
      // Marking DONE stamps completion, reopening clears it.
      data.completedAt = body.status === 'DONE' ? new Date() : null
    }
    if (body.dueDate !== undefined) data.dueDate = new Date(body.dueDate)

    const updated = await db.deadline.update({
      where: { id: loaded.deadlineId },
      data,
    })

    await auditMutation(request, user, 'DEADLINE_UPDATE', 'Deadline', updated.id, {
      matterId: loaded.matter.id,
      reference: loaded.matter.reference,
      fields: Object.keys(body),
      status: body.status,
    })

    return ok({ deadline: serializeDeadline(updated) })
  })
}

export async function DELETE(request: Request, context: RouteContext) {
  const { id } = await context.params
  return withUser(async (user) => {
    const loaded = await loadDeadlineForUser(id, user.id)
    if (!loaded) {
      return fail('Deadline not found', 404, 'NOT_FOUND')
    }
    if (!isCaseManager(loaded.matter, user.id)) {
      return fail(
        'Only the lead lawyer or the owning client can delete deadlines',
        403,
        'FORBIDDEN'
      )
    }

    await db.deadline.delete({ where: { id: loaded.deadlineId } })

    await auditMutation(request, user, 'DEADLINE_DELETE', 'Deadline', loaded.deadlineId, {
      matterId: loaded.matter.id,
      reference: loaded.matter.reference,
    })

    return ok({ deleted: true })
  })
}
