// GET  /api/matters/[id]/hearings  Hearings for the matter, newest date first.
// POST /api/matters/[id]/hearings  Schedule a hearing. Lead lawyer or owning client.

import { db } from '@/lib/db'
import { ok, fail, withUser, parseBody } from '@/lib/api'
import { notifyMany, formatDateForNotification } from '@/lib/notifications'
import {
  getMatterForUser,
  createHearingSchema,
  serializeHearing,
  auditMutation,
  isCaseManager,
} from '../../_lib/matter-shared'

type RouteContext = { params: Promise<{ id: string }> }

const MAX_HEARINGS = 200

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params
  return withUser(async (user) => {
    const matter = await getMatterForUser(id, user.id)
    if (!matter) {
      return fail('Matter not found', 404, 'NOT_FOUND')
    }

    const hearings = await db.hearing.findMany({
      where: { matterId: matter.id },
      orderBy: { hearingDate: 'desc' },
      take: MAX_HEARINGS,
    })

    return ok({ items: hearings.map(serializeHearing) })
  })
}

export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params
  return withUser(async (user) => {
    const matter = await getMatterForUser(id, user.id)
    if (!matter) {
      return fail('Matter not found', 404, 'NOT_FOUND')
    }

    if (!isCaseManager(matter, user.id)) {
      return fail(
        'Only the lead lawyer or the owning client can schedule hearings',
        403,
        'FORBIDDEN'
      )
    }

    const body = await parseBody(request, createHearingSchema)

    const hearing = await db.hearing.create({
      data: {
        matterId: matter.id,
        title: body.title,
        courtName: body.courtName && body.courtName.length > 0 ? body.courtName : null,
        judge: body.judge && body.judge.length > 0 ? body.judge : null,
        hearingDate: new Date(body.hearingDate),
        status: 'SCHEDULED',
      },
    })

    await auditMutation(request, user, 'HEARING_CREATE', 'Hearing', hearing.id, {
      matterId: matter.id,
      reference: matter.reference,
      title: hearing.title,
      hearingDate: hearing.hearingDate.toISOString(),
    })

    await notifyMany(
      [matter.clientId, matter.lawyerId].filter((v): v is string => Boolean(v)),
      {
        type: 'HEARING_SCHEDULED',
        title: 'Hearing scheduled',
        body: `${user.name} scheduled "${hearing.title}" for ${formatDateForNotification(hearing.hearingDate)}${hearing.courtName ? ` at ${hearing.courtName}` : ''}.`,
        link: `/dashboard/matters/${matter.id}`,
      },
      user.id
    )

    return ok({ hearing: serializeHearing(hearing) }, 201)
  })
}
