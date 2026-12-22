import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { fail, withUser, clientMeta } from '@/lib/api'
import { audit } from '@/lib/audit'
import { canAccessEvidence } from '../../../documents/access'

// ---------------------------------------------------------------------------
// GET /api/evidence/[id]/report: chain-of-custody report as JSON. Opens in a
// new tab from the evidence detail dialog. Audited and recorded as an
// EXPORTED EvidenceEvent.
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
      select: {
        id: true,
        title: true,
        description: true,
        type: true,
        status: true,
        source: true,
        location: true,
        collectedAt: true,
        sha256: true,
        sizeBytes: true,
        mimeType: true,
        createdAt: true,
        updatedAt: true,
        owner: { select: { name: true } },
        matter: { select: { id: true, title: true, reference: true } },
        document: { select: { id: true, name: true } },
      },
    })
    if (!evidence) {
      return fail('Evidence not found', 404, 'NOT_FOUND')
    }

    await db.evidenceEvent.create({
      data: {
        evidenceId: id,
        action: 'EXPORTED',
        actorId: user.id,
        details: 'Chain of custody report generated',
      },
    })

    const events = await db.evidenceEvent.findMany({
      where: { evidenceId: id },
      orderBy: { occurredAt: 'asc' },
      select: {
        action: true,
        details: true,
        occurredAt: true,
        actor: { select: { name: true } },
      },
    })

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'vault.evidence_export',
      entity: 'Evidence',
      entityId: id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: { title: evidence.title, format: 'chain-of-custody-json' },
    })

    const report = {
      title: 'Chain of custody report',
      generatedAt: new Date().toISOString(),
      generatedBy: user.name,
      evidence: {
        id: evidence.id,
        title: evidence.title,
        description: evidence.description,
        type: evidence.type,
        status: evidence.status,
        source: evidence.source,
        location: evidence.location,
        collectedAt: evidence.collectedAt,
        mimeType: evidence.mimeType,
        sizeBytes: evidence.sizeBytes,
        sha256: evidence.sha256,
        createdAt: evidence.createdAt,
        updatedAt: evidence.updatedAt,
        ownerName: evidence.owner.name,
        matter: evidence.matter,
        documentName: evidence.document?.name ?? null,
      },
      events: events.map((event) => ({
        action: event.action,
        details: event.details,
        occurredAt: event.occurredAt,
        actorName: event.actor?.name ?? 'System',
      })),
    }

    return NextResponse.json(report, {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  })
}
