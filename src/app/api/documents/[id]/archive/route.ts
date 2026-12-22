import { db } from '@/lib/db'
import { ok, fail, withUser, clientMeta } from '@/lib/api'
import { audit } from '@/lib/audit'
import { DOCUMENT_METADATA_SELECT } from '../../access'

// ---------------------------------------------------------------------------
// POST /api/documents/[id]/archive (owner only): sets status ARCHIVED.
// Archived documents keep their bytes and history but stop counting toward
// plan quotas.
// ---------------------------------------------------------------------------

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withUser(async (user) => {
    const { id } = await params
    const existing = await db.document.findUnique({
      where: { id },
      select: { id: true, ownerId: true, name: true, status: true },
    })
    if (!existing) {
      return fail('Document not found', 404, 'NOT_FOUND')
    }
    if (existing.ownerId !== user.id) {
      return fail('Only the document owner can archive it', 403, 'FORBIDDEN')
    }

    const document = await db.document.update({
      where: { id },
      data: { status: 'ARCHIVED', archivedAt: new Date() },
      select: DOCUMENT_METADATA_SELECT,
    })

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'vault.document_archive',
      entity: 'Document',
      entityId: id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: { name: document.name },
    })

    return ok({ document })
  })
}
