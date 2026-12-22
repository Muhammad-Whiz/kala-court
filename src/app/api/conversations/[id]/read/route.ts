// POST /api/conversations/[id]/read: advance my lastReadAt to now.

import { db } from '@/lib/db'
import { ok, fail, withUser } from '@/lib/api'
import { conversationAccessFailure } from '../../relationship'

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  return withUser(async (user) => {
    const denied = await conversationAccessFailure(id, user.id, fail)
    if (denied) return denied

    const now = new Date()
    await db.conversationParticipant.updateMany({
      where: { conversationId: id, userId: user.id },
      data: { lastReadAt: now },
    })

    return ok({ conversationId: id, lastReadAt: now.toISOString() })
  })
}
