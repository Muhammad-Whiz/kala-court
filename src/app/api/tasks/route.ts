// GET  /api/tasks  Task list for the current user.
//                  Filters: status, matterId, mine=assigned|owned.
//                  With matterId, tasks of that matter are returned (matter
//                  access is checked). Otherwise tasks owned by or assigned to
//                  the caller are returned.
// POST /api/tasks  Create a task. On a matter the assignee must belong to the
//                  matter; lawyers assign to members, clients self-assign only.

import { Prisma } from '@prisma/client'
import { db } from '@/lib/db'
import { ok, fail, withUser, parseBody } from '@/lib/api'
import {
  getMatterForUser,
  createTaskSchema,
  serializeTask,
  auditMutation,
  isMatterMember,
  canAssignOthers,
  TASK_STATUSES,
} from '../matters/_lib/matter-shared'

const MAX_TASKS = 200

export async function GET(request: Request) {
  return withUser(async (user) => {
    const url = new URL(request.url)
    const statusParam = url.searchParams.get('status')
    const matterId = url.searchParams.get('matterId')
    const mine = url.searchParams.get('mine')

    const where: Prisma.TaskWhereInput = {}

    if (matterId) {
      const matter = await getMatterForUser(matterId, user.id)
      if (!matter) {
        return fail('Matter not found', 404, 'NOT_FOUND')
      }
      where.matterId = matterId
    } else if (mine === 'assigned') {
      where.assigneeId = user.id
    } else if (mine === 'owned') {
      where.ownerId = user.id
    } else {
      where.OR = [{ ownerId: user.id }, { assigneeId: user.id }]
    }

    if (statusParam) {
      if (!(TASK_STATUSES as readonly string[]).includes(statusParam)) {
        return fail('Unknown task status filter', 400, 'VALIDATION_ERROR')
      }
      where.status = statusParam
    }

    const tasks = await db.task.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: MAX_TASKS,
      include: {
        matter: { select: { id: true, reference: true, title: true } },
        owner: { select: { id: true, name: true } },
        assignee: { select: { id: true, name: true } },
      },
    })

    return ok({ items: tasks.map(serializeTask) })
  })
}

export async function POST(request: Request) {
  return withUser(async (user) => {
    const body = await parseBody(request, createTaskSchema)

    let matterId: string | null = null
    let assigneeId = user.id

    if (body.matterId) {
      const matter = await getMatterForUser(body.matterId, user.id)
      if (!matter) {
        return fail('Matter not found', 404, 'NOT_FOUND')
      }

      if (body.assigneeId && body.assigneeId !== user.id) {
        if (!isMatterMember(matter, body.assigneeId)) {
          return fail('The assignee must be a participant of this matter', 422, 'ASSIGNEE_NOT_PARTICIPANT')
        }
        if (!canAssignOthers(matter, user.id)) {
          return fail(
            'Only lawyers on this matter can assign tasks to others. Clients assign tasks to themselves.',
            403,
            'FORBIDDEN'
          )
        }
        assigneeId = body.assigneeId
      }

      matterId = matter.id
    } else if (body.assigneeId && body.assigneeId !== user.id) {
      return fail('Personal tasks can only be assigned to yourself', 422, 'VALIDATION_ERROR')
    }

    if (assigneeId !== user.id) {
      const assigneeUser = await db.user.findUnique({
        where: { id: assigneeId },
        select: { id: true },
      })
      if (!assigneeUser) {
        return fail('Assignee not found', 422, 'VALIDATION_ERROR')
      }
    }

    const task = await db.task.create({
      data: {
        title: body.title,
        description: body.description && body.description.length > 0 ? body.description : null,
        matterId,
        ownerId: user.id,
        assigneeId,
        dueDate: body.dueDate ? new Date(body.dueDate) : null,
        priority: body.priority ?? 'NORMAL',
        status: 'TODO',
      },
      include: {
        matter: { select: { id: true, reference: true, title: true } },
        owner: { select: { id: true, name: true } },
        assignee: { select: { id: true, name: true } },
      },
    })

    await auditMutation(request, user, 'TASK_CREATE', 'Task', task.id, {
      title: task.title,
      matterId,
      assigneeId,
      priority: task.priority,
    })

    return ok({ task: serializeTask(task) }, 201)
  })
}
