import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, withUser, parseBody, clientMeta } from '@/lib/api'
import { audit } from '@/lib/audit'
import { getEntitlements, checkQuota } from '@/lib/entitlements'
import {
  documentAccessFilter,
  isMatterParticipant,
  DOCUMENT_METADATA_SELECT,
  readUpload,
} from './access'

const DOCUMENT_CATEGORIES = [
  'DOCUMENT',
  'CONTRACT',
  'COURT_FILING',
  'EVIDENCE',
  'NOTE',
  'OTHER',
] as const

// ---------------------------------------------------------------------------
// GET /api/documents?folderId=&matterId=&q=&category=&status=
// Metadata only, newest first, owner or matter participant visibility.
// ---------------------------------------------------------------------------

export async function GET(request: Request) {
  return withUser(async (user) => {
    const url = new URL(request.url)
    const folderId = url.searchParams.get('folderId')
    const matterId = url.searchParams.get('matterId')
    const q = url.searchParams.get('q')?.trim() ?? ''
    const category = url.searchParams.get('category')
    const status = url.searchParams.get('status')

    const where = {
      AND: [
        documentAccessFilter(user.id),
        folderId && folderId !== 'all' ? { folderId } : {},
        matterId && matterId !== 'all' ? { matterId } : {},
        q
          ? {
              OR: [
                { name: { contains: q } },
                { description: { contains: q } },
              ],
            }
          : {},
        category && category !== 'all' ? { category } : {},
        status && status !== 'all' ? { status } : {},
      ],
    }

    const documents = await db.document.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: DOCUMENT_METADATA_SELECT,
      take: 200,
    })

    return ok({ documents })
  })
}

// ---------------------------------------------------------------------------
// POST /api/documents (multipart): file, name?, description?, category?,
// matterId?, folderId?. Creates the Document plus its first DocumentVersion.
// ---------------------------------------------------------------------------

const uploadFieldsSchema = z.object({
  name: z.string().max(200).optional(),
  description: z.string().max(2000).optional(),
  category: z.enum(DOCUMENT_CATEGORIES).optional(),
  matterId: z.string().min(1).max(64).optional(),
  folderId: z.string().min(1).max(64).optional(),
})

export async function POST(request: Request) {
  return withUser(async (user) => {
    const form = await request.formData()
    const file = form.get('file')
    if (!(file instanceof File)) {
      return fail('A file is required', 400, 'BAD_REQUEST')
    }

    const upload = await readUpload(file)
    if (!upload.ok) {
      return fail(upload.message, upload.status, upload.code)
    }

    const parsed = uploadFieldsSchema.safeParse({
      name: form.get('name') ?? undefined,
      description: form.get('description') ?? undefined,
      category: form.get('category') ?? undefined,
      matterId: form.get('matterId') ?? undefined,
      folderId: form.get('folderId') ?? undefined,
    })
    if (!parsed.success) {
      return fail('Invalid upload metadata', 422, 'VALIDATION_ERROR')
    }
    const fields = parsed.data

    if (fields.matterId) {
      const allowed = await isMatterParticipant(user.id, fields.matterId)
      if (!allowed) {
        return fail('You do not have access to this matter', 403, 'FORBIDDEN')
      }
    }

    if (fields.folderId) {
      const folder = await db.folder.findUnique({
        where: { id: fields.folderId },
        select: { id: true, ownerId: true },
      })
      if (!folder || folder.ownerId !== user.id) {
        return fail('Folder not found', 404, 'NOT_FOUND')
      }
    }

    const entitlements = await getEntitlements(user.id)
    const documentsQuota = checkQuota(entitlements, 'documents')
    if (!documentsQuota.allowed) {
      return fail(
        documentsQuota.reason ?? 'Document limit reached',
        403,
        'QUOTA_EXCEEDED'
      )
    }
    const storageQuota = checkQuota(
      entitlements,
      'storageMb',
      Math.max(1, Math.ceil(upload.value.size / (1024 * 1024)))
    )
    if (!storageQuota.allowed) {
      return fail(
        storageQuota.reason ?? 'Storage limit reached',
        403,
        'QUOTA_EXCEEDED'
      )
    }

    const document = await db.document.create({
      data: {
        ownerId: user.id,
        matterId: fields.matterId ?? null,
        folderId: fields.folderId ?? null,
        name: fields.name?.trim() || upload.value.name,
        description: fields.description?.trim() || null,
        mimeType: upload.value.mimeType,
        category: fields.category ?? 'DOCUMENT',
        sizeBytes: upload.value.size,
        data: upload.value.bytes,
        sha256: upload.value.hash,
        currentVersion: 1,
        status: 'ACTIVE',
        versions: {
          create: {
            version: 1,
            sizeBytes: upload.value.size,
            data: upload.value.bytes,
            sha256: upload.value.hash,
            uploadedById: user.id,
          },
        },
      },
      select: DOCUMENT_METADATA_SELECT,
    })

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'vault.document_upload',
      entity: 'Document',
      entityId: document.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: {
        name: document.name,
        sizeBytes: document.sizeBytes,
        sha256: document.sha256,
        category: document.category,
      },
    })

    return ok({ document }, 201)
  })
}
