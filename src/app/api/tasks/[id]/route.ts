// PATCH  /api/tasks/[id]  Update a task. Owner or assignee.
// DELETE /api/tasks/[id]  Delete a task. Owner only.

import { db } from '@/lib/db'
import { ok, fail, withUser, parseBody } from '@/lib/api'
import { updateTaskSchema, serializeTask, auditMutation } from '../../matters/_lib/matter-shared'

type RouteContext = { params: Promise<{ id: string }> }

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params
  return withUser(async (user) => {
    const task = await db.task.findUnique({
      where: { id },
      include: {
        matter: { select: { id: true, reference: true, title: true } },
        owner: { select: { id: true, name: true } },
        assignee: { select: { id: true, name: true } },
      },
    })
    if (!task) {
      return fail('Task not found', 404, 'NOT_FOUND')
    }

    const isOwner = task.ownerId === user.id
    const isAssignee = task.assigneeId === user.id
    if (!isOwner && !isAssignee) {
      return fail('Only the owner or the assignee can update this task', 403, 'FORBIDDEN')
    }

    const body = await parseBody(request, updateTaskSchema)

    const data: {
      title?: string
      description?: string | null
      status?: string
      dueDate?: Date | null
      priority?: string
      completedAt?: Date | null
    } = {}
    if (body.title !== undefined) data.title = body.title
    if (body.description !== undefined) {
      data.description = body.description && body.description.length > 0 ? body.description : null
    }
    if (body.status !== undefined) {
      data.status = body.status
      // Moving to DONE stamps completion, moving away clears it.
      data.completedAt = body.status === 'DONE' ? new Date() : null
    }
    if (body.dueDate !== undefined) {
      data.dueDate = body.dueDate === null ? null : new Date(body.dueDate)
    }
    if (body.priority !== undefined) data.priority = body.priority

    const updated = await db.task.update({
      where: { id: task.id },
      data,
      include: {
        matter: { select: { id: true, reference: true, title: true } },
        owner: { select: { id: true, name: true } },
        assignee: { select: { id: true, name: true } },
      },
    })

    await auditMutation(request, user, 'TASK_UPDATE', 'Task', task.id, {
      fields: Object.keys(body),
      status: body.status,
    })

    return ok({ task: serializeTask(updated) })
  })
}

export async function DELETE(request: Request, context: RouteContext) {
  const { id } = await context.params
  return withUser(async (user) => {
    const task = await db.task.findUnique({
      where: { id },
      select: { id: true, ownerId: true, title: true },
    })
    if (!task) {
      return fail('Task not found', 404, 'NOT_FOUND')
    }

    if (task.ownerId !== user.id) {
      return fail('Only the task owner can delete it', 403, 'FORBIDDEN')
    }

    await db.task.delete({ where: { id: task.id } })

    await auditMutation(request, user, 'TASK_DELETE', 'Task', task.id, {
      title: task.title,
    })

    return ok({ deleted: true })
  })
}
