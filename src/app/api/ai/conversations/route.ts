import { ok, withUser } from '@/lib/api'
import { db } from '@/lib/db'

export async function GET() {
  return withUser(async (user) => {
    const conversations = await db.aiConversation.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: 'desc' },
      take: 50,
      include: { _count: { select: { messages: true } } },
    })

    return ok({
      conversations: conversations.map((conversation) => ({
        id: conversation.id,
        title: conversation.title,
        mode: conversation.mode,
        createdAt: conversation.createdAt,
        updatedAt: conversation.updatedAt,
        messageCount: conversation._count.messages,
      })),
    })
  })
}
