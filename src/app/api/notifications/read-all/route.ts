import { ok, withUser, handleApiError } from '@/lib/api'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

// Mark every unread notification for the signed-in user as read.
export async function POST() {
  return withUser(async (user) => {
    try {
      const result = await db.notification.updateMany({
        where: { userId: user.id, readAt: null },
        data: { readAt: new Date() },
      })
      return ok({ updated: result.count })
    } catch (error) {
      return handleApiError(error)
    }
  })
}
