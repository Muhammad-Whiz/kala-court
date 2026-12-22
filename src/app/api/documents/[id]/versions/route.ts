import { db } from '@/lib/db'
import { ok, fail, withUser, clientMeta } from '@/lib/api'
import { audit } from '@/lib/audit'
import { canAccessDocument, readUpload } from '../../access'

// ---------------------------------------------------------------------------
// GET /api/documents/[id]/versions: version history, metadata only.
// Owner or matter participants.
// ---------------------------------------------------------------------------

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withUser(async (user) => {
    const { id } = await params
    if (!(await canAccessDocument(user.id, id))) {
      return fail('Document not found', 404, 'NOT_FOUND')
    }

    const versions = await db.documentVersion.findMany({
      where: { documentId: id },
      orderBy: { version: 'desc' },
      select: {
        id: true,
        version: true,
        sizeBytes: true,
        sha256: true,
        note: true,
        createdAt: true,
        uploadedBy: { select: { id: true, name: true } },
      },
    })

    return ok({ versions })
  })
}

// ---------------------------------------------------------------------------
// POST /api/documents/[id]/versions (multipart: file, note?): owner only.
// Creates the next version, then moves the document onto the new bytes.
// ---------------------------------------------------------------------------

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withUser(async (user) => {
    const { id } = await params
    const existing = await db.document.findUnique({
      where: { id },
      select: { id: true, ownerId: true, name: true },
    })
    if (!existing) {
      return fail('Document not found', 404, 'NOT_FOUND')
    }
    if (existing.ownerId !== user.id) {
      return fail(
        'Only the document owner can upload a new version',
        403,
        'FORBIDDEN'
      )
    }

    const form = await request.formData()
    const file = form.get('file')
    const upload = await readUpload(file)
    if (!upload.ok) {
      return fail(upload.message, upload.status, upload.code)
    }
    const noteRaw = form.get('note')
    const note =
      typeof noteRaw === 'string' && noteRaw.trim() ? noteRaw.trim().slice(0, 500) : null

    const maxRow = await db.documentVersion.aggregate({
      where: { documentId: id },
      _max: { version: true },
    })
    const nextVersion = (maxRow._max.version ?? 0) + 1

    const result = await db.$transaction(async (tx) => {
      const version = await tx.documentVersion.create({
        data: {
          documentId: id,
          version: nextVersion,
          sizeBytes: upload.value.size,
          data: upload.value.bytes,
          sha256: upload.value.hash,
          note,
          uploadedById: user.id,
        },
        select: {
          id: true,
          version: true,
          sizeBytes: true,
          sha256: true,
          note: true,
          createdAt: true,
          uploadedBy: { select: { id: true, name: true } },
        },
      })

      const document = await tx.document.update({
        where: { id },
        data: {
          data: upload.value.bytes,
          sha256: upload.value.hash,
          sizeBytes: upload.value.size,
          mimeType: upload.value.mimeType,
          currentVersion: nextVersion,
          status: 'ACTIVE',
          archivedAt: null,
        },
        select: { id: true, name: true, currentVersion: true, sizeBytes: true, sha256: true },
      })

      return { version, document }
    })

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'vault.document_version',
      entity: 'Document',
      entityId: id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: {
        version: nextVersion,
        sizeBytes: upload.value.size,
        sha256: upload.value.hash,
        note,
      },
    })

    return ok({ version: result.version, document: result.document }, 201)
  })
}
