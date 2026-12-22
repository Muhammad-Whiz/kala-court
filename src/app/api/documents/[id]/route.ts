import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, withUser, parseBody, clientMeta } from '@/lib/api'
import { audit } from '@/lib/audit'
import {
  canAccessDocument,
  DOCUMENT_METADATA_SELECT,
  sha256Of,
} from '../access'

const DOCUMENT_CATEGORIES = [
  'DOCUMENT',
  'CONTRACT',
  'COURT_FILING',
  'EVIDENCE',
  'NOTE',
  'OTHER',
] as const

const patchSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).nullable().optional(),
  category: z.enum(DOCUMENT_CATEGORIES).optional(),
  folderId: z.string().min(1).nullable().optional(),
})

// ---------------------------------------------------------------------------
// GET /api/documents/[id]: metadata, version list (no bytes) and a live
// integrity flag computed from the stored bytes.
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

    const document = await db.document.findUnique({
      where: { id },
      select: {
        ...DOCUMENT_METADATA_SELECT,
        data: true,
        versions: {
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
        },
      },
    })
    if (!document) {
      return fail('Document not found', 404, 'NOT_FOUND')
    }

    const { data, ...metadata } = document
    const intact = sha256Of(data) === document.sha256

    return ok({
      document: {
        ...metadata,
        integrity: { intact, algorithm: 'SHA-256' },
      },
      versions: document.versions,
    })
  })
}

// ---------------------------------------------------------------------------
// PATCH /api/documents/[id]: rename, re-describe, re-categorise, move folder.
// Owner only.
// ---------------------------------------------------------------------------

export async function PATCH(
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
      return fail('Only the document owner can edit it', 403, 'FORBIDDEN')
    }

    const body = await parseBody(request, patchSchema)

    if (body.folderId) {
      const folder = await db.folder.findUnique({
        where: { id: body.folderId },
        select: { id: true, ownerId: true },
      })
      if (!folder || folder.ownerId !== user.id) {
        return fail('Folder not found', 404, 'NOT_FOUND')
      }
    }

    const document = await db.document.update({
      where: { id },
      data: {
        name: body.name?.trim() || undefined,
        description:
          body.description === undefined ? undefined : body.description,
        category: body.category,
        folderId: body.folderId === undefined ? undefined : body.folderId,
      },
      select: DOCUMENT_METADATA_SELECT,
    })

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'vault.document_update',
      entity: 'Document',
      entityId: id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: {
        fields: Object.keys(body),
        name: document.name,
      },
    })

    return ok({ document })
  })
}

// ---------------------------------------------------------------------------
// DELETE /api/documents/[id]: permanent delete. Document versions cascade
// with the row; share links cascade; evidence keeps its metadata and loses
// the file reference (SetNull).
// ---------------------------------------------------------------------------

export async function DELETE(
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
      return fail('Only the document owner can delete it', 403, 'FORBIDDEN')
    }

    await db.document.delete({ where: { id } })

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'vault.document_delete',
      entity: 'Document',
      entityId: id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: { name: existing.name, permanent: true },
    })

    return ok({ deleted: true })
  })
}
