import { db } from '@/lib/db'
import { ok, fail, withUser, clientMeta } from '@/lib/api'
import { audit } from '@/lib/audit'
import { EVIDENCE_METADATA_SELECT } from '../../../documents/access'

// ---------------------------------------------------------------------------
// POST /api/evidence/[id]/unlock (owner only): sets status ACTIVE again.
// The event vocabulary does not include an UNLOCKED action, so the change is
// recorded as a NOTE event with explicit details.
// ---------------------------------------------------------------------------

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withUser(async (user) => {
    const { id } = await params
    const existing = await db.evidence.findUnique({
      where: { id },
      select: { id: true, ownerId: true, title: true, status: true },
    })
    if (!existing) {
      return fail('Evidence not found', 404, 'NOT_FOUND')
    }
    if (existing.ownerId !== user.id) {
      return fail('Only the evidence owner can unlock it', 403, 'FORBIDDEN')
    }

    const evidence = await db.evidence.update({
      where: { id },
      data: { status: 'ACTIVE' },
      select: EVIDENCE_METADATA_SELECT,
    })

    await db.evidenceEvent.create({
      data: {
        evidenceId: id,
        action: 'NOTE',
        actorId: user.id,
        details: 'Evidence unlocked',
      },
    })

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'vault.evidence_unlock',
      entity: 'Evidence',
      entityId: id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: { title: existing.title },
    })

    return ok({ evidence })
  })
}
