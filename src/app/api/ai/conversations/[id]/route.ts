import { z } from 'zod'
import { clientMeta, fail, ok, parseBody, withUser } from '@/lib/api'
import { audit } from '@/lib/audit'
import { db } from '@/lib/db'

type RouteContext = { params: Promise<{ id: string }> }

async function loadOwnConversation(id: string, userId: string) {
  return db.aiConversation.findFirst({
    where: { id, userId },
  })
}

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params
  return withUser(async (user) => {
    const conversation = await loadOwnConversation(id, user.id)
    if (!conversation) {
      return fail('Conversation not found', 404, 'NOT_FOUND')
    }

    const messages = await db.aiMessage.findMany({
      where: { conversationId: conversation.id },
      orderBy: { createdAt: 'asc' },
    })

    return ok({
      conversation: {
        id: conversation.id,
        title: conversation.title,
        mode: conversation.mode,
        createdAt: conversation.createdAt,
        updatedAt: conversation.updatedAt,
      },
      messages,
    })
  })
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params
  return withUser(async (user) => {
    const body = await parseBody(
      request,
      z.object({
        title: z
          .string()
          .min(1, 'Title is required')
          .max(120, 'Title must be 120 characters or fewer'),
      })
    )

    const conversation = await loadOwnConversation(id, user.id)
    if (!conversation) {
      return fail('Conversation not found', 404, 'NOT_FOUND')
    }

    const updated = await db.aiConversation.update({
      where: { id: conversation.id },
      data: { title: body.title.trim() },
    })

    return ok({
      conversation: {
        id: updated.id,
        title: updated.title,
        mode: updated.mode,
        createdAt: updated.createdAt,
        updatedAt: updated.updatedAt,
      },
    })
  })
}

export async function DELETE(request: Request, context: RouteContext) {
  const { id } = await context.params
  return withUser(async (user) => {
    const conversation = await loadOwnConversation(id, user.id)
    if (!conversation) {
      return fail('Conversation not found', 404, 'NOT_FOUND')
    }

    await db.aiConversation.delete({ where: { id: conversation.id } })

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'ai.conversation.deleted',
      entity: 'AiConversation',
      entityId: conversation.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    })

    return ok({ deleted: true })
  })
}
