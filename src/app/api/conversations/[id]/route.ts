// GET /api/conversations/[id]: full thread (last 100 messages ascending),
// participants and my read state. Marks nothing as read.

import { db } from '@/lib/db'
import { ok, fail, withUser } from '@/lib/api'
import { conversationAccessFailure } from '../relationship'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  return withUser(async (user) => {
    const denied = await conversationAccessFailure(id, user.id, fail)
    if (denied) return denied

    const conversation = await db.conversation.findUnique({
      where: { id },
      include: {
        matter: { select: { id: true, reference: true } },
        participants: {
          include: { user: { select: { id: true, name: true, role: true } } },
        },
      },
    })
    if (!conversation) {
      return fail('Conversation not found.', 404, 'NOT_FOUND')
    }

    const mine = conversation.participants.find((p) => p.userId === user.id)
    if (!mine) {
      return fail('You are not a participant in this conversation.', 403, 'FORBIDDEN')
    }

    const rawMessages = await db.message.findMany({
      where: { conversationId: id },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        sender: { select: { id: true, name: true } },
        attachment: {
          select: { id: true, name: true, mimeType: true, sizeBytes: true },
        },
      },
    })

    const messages = rawMessages
      .reverse()
      .map((m) => ({
        id: m.id,
        body: m.body,
        createdAt: m.createdAt.toISOString(),
        senderId: m.senderId,
        senderName: m.sender.name,
        mine: m.senderId === user.id,
        attachment: m.attachment
          ? {
              id: m.attachment.id,
              name: m.attachment.name,
              mimeType: m.attachment.mimeType,
              sizeBytes: m.attachment.sizeBytes,
            }
          : null,
      }))

    return ok({
      conversation: {
        id: conversation.id,
        type: conversation.type,
        matterId: conversation.matter?.id ?? null,
        matterReference: conversation.matter?.reference ?? null,
        participants: conversation.participants.map((p) => ({
          id: p.userId,
          name: p.user.name,
          role: p.role,
          lastReadAt: p.lastReadAt.toISOString(),
        })),
      },
      messages,
      myLastReadAt: mine.lastReadAt.toISOString(),
    })
  })
}
