// GET /api/calendar/contacts
// Users I can schedule with or message: every user I share a legal
// relationship with (matter, consultation or engagement).

import { db } from '@/lib/db'
import { ok, withUser } from '@/lib/api'
import { listRelatedUserIds } from '../../conversations/relationship'

export async function GET() {
  return withUser(async (user) => {
    const relatedIds = await listRelatedUserIds(user.id)

    if (relatedIds.length === 0) {
      return ok({ contacts: [] })
    }

    const users = await db.user.findMany({
      where: { id: { in: relatedIds } },
      select: { id: true, name: true, role: true },
      orderBy: { name: 'asc' },
    })

    return ok({ contacts: users })
  })
}
