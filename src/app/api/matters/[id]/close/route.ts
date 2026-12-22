// POST /api/matters/[id]/close  Close a matter. Lead lawyer or owning client.

import { db } from '@/lib/db'
import { ok, fail, withUser, parseBody } from '@/lib/api'
import {
  getMatterForUser,
  closeMatterSchema,
  serializeMatter,
  auditMutation,
  recordStatusEvent,
  isCaseManager,
  humanizeStatus,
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
      return fail('Only the lead lawyer or the owning client can close this matter', 403, 'FORBIDDEN')
    }
    if (matter.status === 'CLOSED') {
      return fail('This matter is already closed', 400, 'ALREADY_CLOSED')
    }
    if (matter.status === 'ARCHIVED') {
      return fail('Archived matters cannot be closed', 400, 'MATTER_ARCHIVED')
    }

    const body = await parseBody(request, closeMatterSchema)
    const closedAt = new Date()
    const note = body.note && body.note.length > 0 ? body.note : null

    const updated = await db.matter.update({
      where: { id: matter.id },
      data: { status: 'CLOSED', closedAt },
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
      `Matter closed from ${humanizeStatus(matter.status)}`,
      note ?? `Closed by ${user.name}`,
      user.id
    )

    await auditMutation(request, user, 'MATTER_CLOSE', 'Matter', matter.id, {
      reference: matter.reference,
      statusFrom: matter.status,
      hadNote: Boolean(note),
    })

    return ok({ matter: serializeMatter(updated) })
  })
}
