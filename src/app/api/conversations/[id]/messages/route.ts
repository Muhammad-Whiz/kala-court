// POST /api/conversations/[id]/messages: send a message in a conversation I
// belong to, optionally attaching a document I own or one on a shared matter.

import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, withUser, parseBody } from '@/lib/api'
import { audit } from '@/lib/audit'
import { notifyMany } from '@/lib/notifications'
import { conversationAccessFailure } from '../../relationship'

const sendSchema = z.object({
  body: z
    .string()
    .min(1, 'Message cannot be empty.')
    .max(5000, 'Message cannot exceed 5000 characters.'),
  attachmentId: z.string().optional().nullable(),
})

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  return withUser(async (user) => {
    const denied = await conversationAccessFailure(id, user.id, fail)
    if (denied) return denied

    const input = await parseBody(request, sendSchema)

    let attachmentId: string | null = null
    if (input.attachmentId) {
      const doc = await db.document.findUnique({
        where: { id: input.attachmentId },
        select: { id: true, name: true, ownerId: true, matterId: true },
      })
      if (!doc) {
        return fail('Attachment not found.', 404, 'NOT_FOUND')
      }
      const ownedByMe = doc.ownerId === user.id
      const onSharedMatter = doc.matterId
        ? await db.matter.findFirst({
            where: {
              id: doc.matterId,
              OR: [{ clientId: user.id }, { lawyerId: user.id }],
            },
            select: { id: true },
          })
        : null
      if (!ownedByMe && !onSharedMatter) {
        return fail(
          'You can only attach documents you own or documents on a matter you are part of.',
          403,
          'FORBIDDEN'
        )
      }
      attachmentId = doc.id
    }

    const message = await db.message.create({
      data: {
        conversationId: id,
        senderId: user.id,
        body: input.body,
        attachmentId,
      },
      include: {
        sender: { select: { id: true, name: true } },
        attachment: {
          select: { id: true, name: true, mimeType: true, sizeBytes: true },
        },
      },
    })

    await db.conversation.update({
      where: { id },
      data: { lastMessageAt: message.createdAt },
    })

    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'message.sent',
      entity: 'Message',
      entityId: message.id,
      metadata: { conversationId: id, hasAttachment: Boolean(attachmentId) },
    })

    // Notify every other participant in the conversation.
    const participants = await db.conversationParticipant.findMany({
      where: { conversationId: id },
      select: { userId: true },
    })
    await notifyMany(
      participants.map((p) => p.userId),
      {
        type: 'MESSAGE_RECEIVED',
        title: `New message from ${user.name}`,
        body: message.body.length > 140 ? `${message.body.slice(0, 140)}…` : message.body,
        link: '/dashboard/messages',
      },
      user.id
    )

    return ok(
      {
        message: {
          id: message.id,
          body: message.body,
          createdAt: message.createdAt.toISOString(),
          senderId: message.senderId,
          senderName: message.sender.name,
          mine: true,
          attachment: message.attachment
            ? {
                id: message.attachment.id,
                name: message.attachment.name,
                mimeType: message.attachment.mimeType,
                sizeBytes: message.attachment.sizeBytes,
              }
            : null,
        },
      },
      201
    )
  })
}
