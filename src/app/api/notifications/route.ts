import { ok, withUser, handleApiError } from '@/lib/api'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

const MAX_LIMIT = 100

// Notification centre feed for the signed-in user. Unread items carry
// readAt: null. ?unread=true filters to unread only.
export async function GET(request: Request) {
  return withUser(async (user) => {
    try {
      const unreadOnly = new URL(request.url).searchParams.get('unread') === 'true'

      const [rows, unreadCount] = await Promise.all([
        db.notification.findMany({
          where: { userId: user.id, ...(unreadOnly ? { readAt: null } : {}) },
          orderBy: { createdAt: 'desc' },
          take: MAX_LIMIT,
        }),
        db.notification.count({ where: { userId: user.id, readAt: null } }),
      ])

      return ok({ items: rows, unreadCount })
    } catch (error) {
      return handleApiError(error)
    }
  })
}
