// GET  /api/matters/[id]/events  Case timeline, newest first.
// POST /api/matters/[id]/events  Add an event. Any matter member may write.

import { db } from '@/lib/db'
import { ok, fail, withUser, parseBody } from '@/lib/api'
import {
  getMatterForUser,
  createEventSchema,
  serializeEvent,
  auditMutation,
  isMatterMember,
} from '../../_lib/matter-shared'

type RouteContext = { params: Promise<{ id: string }> }

const MAX_EVENTS = 200

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params
  return withUser(async (user) => {
    const matter = await getMatterForUser(id, user.id)
    if (!matter) {
      return fail('Matter not found', 404, 'NOT_FOUND')
    }

    const events = await db.caseEvent.findMany({
      where: { matterId: matter.id },
      orderBy: [{ eventDate: 'desc' }, { createdAt: 'desc' }],
      take: MAX_EVENTS,
      include: { createdBy: { select: { name: true } } },
    })

    return ok({ items: events.map(serializeEvent) })
  })
}

export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params
  return withUser(async (user) => {
    const matter = await getMatterForUser(id, user.id)
    if (!matter) {
      return fail('Matter not found', 404, 'NOT_FOUND')
    }

    if (!isMatterMember(matter, user.id)) {
      return fail('You do not have permission to add events to this matter', 403, 'FORBIDDEN')
    }

    const body = await parseBody(request, createEventSchema)

    const event = await db.caseEvent.create({
      data: {
        matterId: matter.id,
        type: body.type,
        title: body.title,
        description: body.description && body.description.length > 0 ? body.description : null,
        eventDate: body.eventDate ? new Date(body.eventDate) : new Date(),
        createdById: user.id,
      },
      include: { createdBy: { select: { name: true } } },
    })

    await auditMutation(request, user, 'EVENT_CREATE', 'CaseEvent', event.id, {
      matterId: matter.id,
      reference: matter.reference,
      type: event.type,
      title: event.title,
    })

    return ok({ event: serializeEvent(event) }, 201)
  })
}
