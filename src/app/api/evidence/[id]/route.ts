import { db } from '@/lib/db'
import { ok, fail, withUser, clientMeta } from '@/lib/api'
import { audit } from '@/lib/audit'
import { canAccessEvidence, EVIDENCE_METADATA_SELECT } from '../../documents/access'

// ---------------------------------------------------------------------------
// GET /api/evidence/[id]: full detail plus the chain-of-custody event list.
// Every authenticated detail view records a VIEWED EvidenceEvent with the
// actor. Owner or matter participants.
// ---------------------------------------------------------------------------

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withUser(async (user) => {
    const { id } = await params
    if (!(await canAccessEvidence(user.id, id))) {
      return fail('Evidence not found', 404, 'NOT_FOUND')
    }

    const evidence = await db.evidence.findUnique({
      where: { id },
      select: EVIDENCE_METADATA_SELECT,
    })
    if (!evidence) {
      return fail('Evidence not found', 404, 'NOT_FOUND')
    }

    await db.evidenceEvent.create({
      data: {
        evidenceId: id,
        action: 'VIEWED',
        actorId: user.id,
        details: 'Viewed in Kala Vault',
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
      metadata: { action: 'VIEWED' },
    })

    const events = await db.evidenceEvent.findMany({
      where: { evidenceId: id },
      orderBy: { occurredAt: 'asc' },
      select: {
        id: true,
        action: true,
        actorId: true,
        details: true,
        occurredAt: true,
        actor: { select: { id: true, name: true } },
      },
    })

    return ok({ evidence, events })
  })
}
