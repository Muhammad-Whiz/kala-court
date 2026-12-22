// POST /api/matters/[id]/archive  Archive a closed matter. Lead lawyer or owning client.

import { db } from '@/lib/db'
import { ok, fail, withUser } from '@/lib/api'
import {
  getMatterForUser,
  serializeMatter,
  auditMutation,
  recordStatusEvent,
  isCaseManager,
} from '../../_lib/matter-shared'

type RouteContext = { params: Promise<{ id: string }> }

export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params
  return withUser(async (user) => {
    const matter = await getMatterForUser(id, user.id)
    if (!matter) {
      return fail('Matter not found', 404, 'NOT_FOUND')
    }

    if (!isCaseManager(matter, user.id)) {
      return fail(
        'Only the lead lawyer or the owning client can archive this matter',
        403,
        'FORBIDDEN'
      )
    }
    if (matter.status === 'ARCHIVED') {
      return fail('This matter is already archived', 400, 'ALREADY_ARCHIVED')
    }
    if (matter.status !== 'CLOSED') {
      return fail('Only closed matters can be archived', 400, 'MATTER_NOT_CLOSED')
    }

    const updated = await db.matter.update({
      where: { id: matter.id },
      data: { status: 'ARCHIVED' },
      include: {
        client: { select: { id: true, name: true, email: true, role: true } },
        lawyer: { select: { id: true, name: true, email: true, role: true } },
        practiceArea: { select: { id: true, key: true, name: true } },
        participants: {
          orderBy: { addedAt: 'asc' as const },
          include: {
            user: { select: { id: true, name: true, email: true, role: true } },
          },
        },
      },
    })

    await recordStatusEvent(
      matter.id,
      'Matter archived',
      `Archived by ${user.name}`,
      user.id
    )

    await auditMutation(request, user, 'MATTER_ARCHIVE', 'Matter', matter.id, {
      reference: matter.reference,
      statusFrom: matter.status,
    })

    return ok({ matter: serializeMatter(updated) })
  })
}
