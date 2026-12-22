// GET  /api/matters/[id]/deadlines  Deadlines ordered by due date.
// POST /api/matters/[id]/deadlines  Add a deadline. Lead lawyer or owning client.

import { db } from '@/lib/db'
import { ok, fail, withUser, parseBody } from '@/lib/api'
import { notifyMany, formatDateForNotification } from '@/lib/notifications'
import {
  getMatterForUser,
  createDeadlineSchema,
  serializeDeadline,
  auditMutation,
  isCaseManager,
} from '../../_lib/matter-shared'

type RouteContext = { params: Promise<{ id: string }> }

const MAX_DEADLINES = 200

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params
  return withUser(async (user) => {
    const matter = await getMatterForUser(id, user.id)
    if (!matter) {
      return fail('Matter not found', 404, 'NOT_FOUND')
    }

    const deadlines = await db.deadline.findMany({
      where: { matterId: matter.id },
      orderBy: { dueDate: 'asc' },
      take: MAX_DEADLINES,
    })

    return ok({ items: deadlines.map(serializeDeadline) })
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
        'Only the lead lawyer or the owning client can add deadlines',
        403,
        'FORBIDDEN'
      )
    }

    const body = await parseBody(request, createDeadlineSchema)

    const deadline = await db.deadline.create({
      data: {
        matterId: matter.id,
        title: body.title,
        description: body.description && body.description.length > 0 ? body.description : null,
        dueDate: new Date(body.dueDate),
        category: body.category,
        status: 'OPEN',
        reminderDays: body.reminderDays,
      },
    })

    await auditMutation(request, user, 'DEADLINE_CREATE', 'Deadline', deadline.id, {
      matterId: matter.id,
      reference: matter.reference,
      title: deadline.title,
      dueDate: deadline.dueDate.toISOString(),
      category: deadline.category,
    })

    await notifyMany(
      [matter.clientId, matter.lawyerId].filter((v): v is string => Boolean(v)),
      {
        type: 'DEADLINE_ADDED',
        title: 'Deadline added',
        body: `${user.name} added the deadline "${deadline.title}" due ${formatDateForNotification(deadline.dueDate)}.`,
        link: `/dashboard/matters/${matter.id}`,
      },
      user.id
    )

    return ok({ deadline: serializeDeadline(deadline) }, 201)
  })
}
