import { ok, fail, withUser, handleApiError } from '@/lib/api'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

// Mark one of my notifications as read. Ownership is enforced: a user can
// never touch another user's notification row.
export async function PATCH(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withUser(async (user) => {
    try {
      const { id } = await params

      const existing = await db.notification.findUnique({
        where: { id },
        select: { id: true, userId: true, readAt: true },
      })
      if (!existing || existing.userId !== user.id) {
        return fail('Notification not found', 404, 'NOT_FOUND')
      }
      if (existing.readAt) {
        return ok({ id, readAt: existing.readAt, alreadyRead: true })
      }

      const readAt = new Date()
      await db.notification.update({ where: { id }, data: { readAt } })
      return ok({ id, readAt, alreadyRead: false })
    } catch (error) {
      return handleApiError(error)
    }
  })
}
