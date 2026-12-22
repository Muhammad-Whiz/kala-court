// GET /api/conversations/[id]/stream?after=ISO
// Lightweight poll endpoint: messages created after the given timestamp
// (ascending) plus my current unread count. Designed for a 4 second polling
// loop; the only work beyond the session check is the participant lookup.

import { db } from '@/lib/db'
import { ok, fail, withUser } from '@/lib/api'
import { conversationAccessFailure } from '../../relationship'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  return withUser(async (user) => {
    const denied = await conversationAccessFailure(id, user.id, fail)
    if (denied) return denied

    const afterRaw = new URL(request.url).searchParams.get('after')
    let after: Date | null = null
    if (afterRaw) {
      after = new Date(afterRaw)
      if (Number.isNaN(after.getTime())) {
        return fail('Invalid after parameter. Provide an ISO timestamp.', 400, 'VALIDATION_ERROR')
      }
    }

    const membership = await db.conversationParticipant.findFirst({
      where: { conversationId: id, userId: user.id },
      select: { lastReadAt: true },
    })

    const [messages, unreadCount] = await Promise.all([
      db.message.findMany({
        where: {
          conversationId: id,
          ...(after ? { createdAt: { gt: after } } : {}),
        },
        orderBy: { createdAt: 'asc' },
        take: 200,
        include: {
          sender: { select: { id: true, name: true } },
          attachment: {
            select: { id: true, name: true, mimeType: true, sizeBytes: true },
          },
        },
      }),
      db.message.count({
        where: {
          conversationId: id,
          senderId: { not: user.id },
          createdAt: { gt: membership?.lastReadAt ?? new Date(0) },
        },
      }),
    ])

    return ok({
      messages: messages.map((m) => ({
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
      })),
      unreadCount,
      myLastReadAt: membership?.lastReadAt.toISOString() ?? null,
      serverTime: new Date().toISOString(),
    })
  })
}
