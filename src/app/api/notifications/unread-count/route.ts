import { ok, withUser, handleApiError } from '@/lib/api'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

// Lightweight unread counter for the notification bell. Polled by the
// dashboard shell; deliberately cheap: a single count query.
export async function GET() {
  return withUser(async (user) => {
    try {
      const count = await db.notification.count({
        where: { userId: user.id, readAt: null },
      })
      return ok({ count })
    } catch (error) {
      return handleApiError(error)
    }
  })
}
