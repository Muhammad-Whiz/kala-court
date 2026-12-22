import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, withUser, parseBody, clientMeta } from '@/lib/api'
import { audit } from '@/lib/audit'
import { canAccessEvidence } from '../../../documents/access'

// ---------------------------------------------------------------------------
// POST /api/evidence/[id]/events {action: NOTE | HASH_VERIFIED | EXPORTED, details?}
// Owner or matter participants. Extends the chain of custody.
// ---------------------------------------------------------------------------

const eventSchema = z.object({
  action: z.enum(['NOTE', 'HASH_VERIFIED', 'EXPORTED']),
  details: z.string().max(1000).optional(),
})

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withUser(async (user) => {
    const { id } = await params
    if (!(await canAccessEvidence(user.id, id))) {
      return fail('Evidence not found', 404, 'NOT_FOUND')
    }

    const body = await parseBody(request, eventSchema)

    const evidence = await db.evidence.findUnique({
      where: { id },
      select: { id: true, title: true },
    })
    if (!evidence) {
      return fail('Evidence not found', 404, 'NOT_FOUND')
    }

    const event = await db.evidenceEvent.create({
      data: {
        evidenceId: id,
        action: body.action,
        actorId: user.id,
        details: body.details?.trim() || null,
      },
      select: {
        id: true,
        action: true,
        actorId: true,
        details: true,
        occurredAt: true,
        actor: { select: { id: true, name: true } },
      },
    })

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'vault.evidence_event',
      entity: 'Evidence',
      entityId: id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: { action: body.action, details: body.details ?? null },
    })

    return ok({ event }, 201)
  })
}
