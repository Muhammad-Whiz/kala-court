// PATCH  /api/hearings/[id]  Update status, outcome, notes or date.
// DELETE /api/hearings/[id]  Remove a hearing.
// Both require the lead lawyer or the owning client of the parent matter.

import { db } from '@/lib/db'
import { ok, fail, withUser, parseBody } from '@/lib/api'
import {
  getMatterForUser,
  updateHearingSchema,
  serializeHearing,
  auditMutation,
  isCaseManager,
} from '../../matters/_lib/matter-shared'

type RouteContext = { params: Promise<{ id: string }> }

async function loadHearingForUser(hearingId: string, userId: string) {
  const hearing = await db.hearing.findUnique({
    where: { id: hearingId },
    select: { id: true, matterId: true },
  })
  if (!hearing) return null
  const matter = await getMatterForUser(hearing.matterId, userId)
  if (!matter) return null
  return { hearingId: hearing.id, matter }
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params
  return withUser(async (user) => {
    const loaded = await loadHearingForUser(id, user.id)
    if (!loaded) {
      return fail('Hearing not found', 404, 'NOT_FOUND')
    }
    if (!isCaseManager(loaded.matter, user.id)) {
      return fail(
        'Only the lead lawyer or the owning client can update hearings',
        403,
        'FORBIDDEN'
      )
    }

    const body = await parseBody(request, updateHearingSchema)

    const data: {
      status?: string
      outcome?: string | null
      notes?: string | null
      hearingDate?: Date
    } = {}
    if (body.status !== undefined) data.status = body.status
    if (body.outcome !== undefined) {
      data.outcome = body.outcome && body.outcome.length > 0 ? body.outcome : null
    }
    if (body.notes !== undefined) {
      data.notes = body.notes && body.notes.length > 0 ? body.notes : null
    }
    if (body.hearingDate !== undefined) data.hearingDate = new Date(body.hearingDate)

    const updated = await db.hearing.update({
      where: { id: loaded.hearingId },
      data,
    })

    await auditMutation(request, user, 'HEARING_UPDATE', 'Hearing', updated.id, {
      matterId: loaded.matter.id,
      reference: loaded.matter.reference,
      fields: Object.keys(body),
    })

    return ok({ hearing: serializeHearing(updated) })
  })
}

export async function DELETE(request: Request, context: RouteContext) {
  const { id } = await context.params
  return withUser(async (user) => {
    const loaded = await loadHearingForUser(id, user.id)
    if (!loaded) {
      return fail('Hearing not found', 404, 'NOT_FOUND')
    }
    if (!isCaseManager(loaded.matter, user.id)) {
      return fail(
        'Only the lead lawyer or the owning client can delete hearings',
        403,
        'FORBIDDEN'
      )
    }

    await db.hearing.delete({ where: { id: loaded.hearingId } })

    await auditMutation(request, user, 'HEARING_DELETE', 'Hearing', loaded.hearingId, {
      matterId: loaded.matter.id,
      reference: loaded.matter.reference,
    })

    return ok({ deleted: true })
  })
}
