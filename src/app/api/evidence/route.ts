import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, withUser, parseBody, clientMeta } from '@/lib/api'
import { audit } from '@/lib/audit'
import { getEntitlements, checkQuota } from '@/lib/entitlements'
import {
  evidenceAccessFilter,
  isMatterParticipant,
  EVIDENCE_METADATA_SELECT,
  readUpload,
} from '../documents/access'

// ---------------------------------------------------------------------------
// GET /api/evidence?matterId=&type=&q=
// ---------------------------------------------------------------------------

export async function GET(request: Request) {
  return withUser(async (user) => {
    const url = new URL(request.url)
    const matterId = url.searchParams.get('matterId')
    const type = url.searchParams.get('type')
    const q = url.searchParams.get('q')?.trim() ?? ''

    const where = {
      AND: [
        evidenceAccessFilter(user.id),
        matterId && matterId !== 'all' ? { matterId } : {},
        type && type !== 'all' ? { type } : {},
        q
          ? {
              OR: [
                { title: { contains: q } },
                { description: { contains: q } },
                { source: { contains: q } },
                { location: { contains: q } },
              ],
            }
          : {},
      ],
    }

    const evidence = await db.evidence.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: { ...EVIDENCE_METADATA_SELECT, _count: { select: { events: true } } },
      take: 200,
    })

    return ok({
      evidence: evidence.map((item) => ({
        ...item,
        eventCount: item._count.events,
        _count: undefined,
      })),
    })
  })
}

// ---------------------------------------------------------------------------
// POST /api/evidence: multipart (file, title, description?, type, source?,
// location?, collectedAt?, matterId?) OR JSON ({documentId, ...}) to register
// an existing owned document as evidence. The bytes of a file upload live in
// an EVIDENCE-category Document row so the vault keeps one storage format.
// ---------------------------------------------------------------------------

const jsonSchema = z.object({
  documentId: z.string().min(1),
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  type: z.enum(['PHOTO', 'VIDEO', 'AUDIO', 'DOCUMENT', 'OTHER']).optional(),
  source: z.string().max(200).optional(),
  location: z.string().max(200).optional(),
  collectedAt: z.string().optional(),
  matterId: z.string().min(1).nullable().optional(),
})

const metadataFields = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  type: z.enum(['PHOTO', 'VIDEO', 'AUDIO', 'DOCUMENT', 'OTHER']),
  source: z.string().max(200).optional(),
  location: z.string().max(200).optional(),
  collectedAt: z.string().optional(),
  matterId: z.string().min(1).nullable().optional(),
})

function parseDate(value: string | undefined): Date | null | string {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'invalid'
  return date
}

export async function POST(request: Request) {
  return withUser(async (user) => {
    const contentType = request.headers.get('content-type') ?? ''

    // ----- JSON: register an existing owned document as evidence -----------
    if (contentType.includes('application/json')) {
      const body = await parseBody(request, jsonSchema)

      const document = await db.document.findUnique({
        where: { id: body.documentId },
        select: {
          id: true,
          ownerId: true,
          matterId: true,
          name: true,
          sha256: true,
          sizeBytes: true,
          mimeType: true,
        },
      })
      if (!document) {
        return fail('Document not found', 404, 'NOT_FOUND')
      }
      if (document.ownerId !== user.id) {
        return fail(
          'Only the document owner can register it as evidence',
          403,
          'FORBIDDEN'
        )
      }

      const matterId = body.matterId === undefined ? document.matterId : body.matterId
      if (matterId && !(await isMatterParticipant(user.id, matterId))) {
        return fail('You do not have access to this matter', 403, 'FORBIDDEN')
      }

      const collected = parseDate(body.collectedAt)
      if (collected === 'invalid') {
        return fail('Collected date is not a valid date', 422, 'VALIDATION_ERROR')
      }

      const evidence = await db.evidence.create({
        data: {
          ownerId: user.id,
          matterId,
          documentId: document.id,
          title: body.title?.trim() || document.name,
          description: body.description?.trim() || null,
          type: body.type ?? 'DOCUMENT',
          source: body.source?.trim() || null,
          location: body.location?.trim() || null,
          collectedAt: collected,
          sha256: document.sha256,
          sizeBytes: document.sizeBytes,
          mimeType: document.mimeType,
          status: 'ACTIVE',
          events: {
            create: {
              action: 'UPLOADED',
              actorId: user.id,
              details: 'Registered from document vault',
            },
          },
        },
        select: EVIDENCE_METADATA_SELECT,
      })

      const meta = clientMeta(request)
      await audit({
        actorId: user.id,
        actorEmail: user.email,
        action: 'vault.evidence_register',
        entity: 'Evidence',
        entityId: evidence.id,
        ip: meta.ip,
        userAgent: meta.userAgent,
        metadata: { title: evidence.title, documentId: document.id, sha256: evidence.sha256 },
      })

      return ok({ evidence }, 201)
    }

    // ----- Multipart: upload a file and wrap it as evidence ---------------
    const form = await request.formData()
    const file = form.get('file')
    const upload = await readUpload(file)
    if (!upload.ok) {
      return fail(upload.message, upload.status, upload.code)
    }

    const parsed = metadataFields.safeParse({
      title: form.get('title') ?? undefined,
      description: form.get('description') ?? undefined,
      type: form.get('type') ?? undefined,
      source: form.get('source') ?? undefined,
      location: form.get('location') ?? undefined,
      collectedAt: form.get('collectedAt') ?? undefined,
      matterId: form.get('matterId') ?? undefined,
    })
    if (!parsed.success) {
      const first = parsed.error.issues[0]
      return fail(
        first ? `${first.path.join('.') || 'input'}: ${first.message}` : 'Invalid evidence metadata',
        422,
        'VALIDATION_ERROR'
      )
    }
    const fields = parsed.data

    if (fields.matterId && !(await isMatterParticipant(user.id, fields.matterId))) {
      return fail('You do not have access to this matter', 403, 'FORBIDDEN')
    }

    const collected = parseDate(fields.collectedAt)
    if (collected === 'invalid') {
      return fail('Collected date is not a valid date', 422, 'VALIDATION_ERROR')
    }

    // The file bytes are stored in a Document row (category EVIDENCE), so
    // document and storage quotas apply to the upload.
    const entitlements = await getEntitlements(user.id)
    const documentsQuota = checkQuota(entitlements, 'documents')
    if (!documentsQuota.allowed) {
      return fail(documentsQuota.reason ?? 'Document limit reached', 403, 'QUOTA_EXCEEDED')
    }
    const storageQuota = checkQuota(
      entitlements,
      'storageMb',
      Math.max(1, Math.ceil(upload.value.size / (1024 * 1024)))
    )
    if (!storageQuota.allowed) {
      return fail(storageQuota.reason ?? 'Storage limit reached', 403, 'QUOTA_EXCEEDED')
    }

    const evidence = await db.$transaction(async (tx) => {
      const document = await tx.document.create({
        data: {
          ownerId: user.id,
          matterId: fields.matterId ?? null,
          name: fields.title.trim() || upload.value.name,
          description: fields.description?.trim() || null,
          mimeType: upload.value.mimeType,
          category: 'EVIDENCE',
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
        select: { id: true, name: true },
      })

      return tx.evidence.create({
        data: {
          ownerId: user.id,
          matterId: fields.matterId ?? null,
          documentId: document.id,
          title: fields.title.trim(),
          description: fields.description?.trim() || null,
          type: fields.type,
          source: fields.source?.trim() || null,
          location: fields.location?.trim() || null,
          collectedAt: collected,
          sha256: upload.value.hash,
          sizeBytes: upload.value.size,
          mimeType: upload.value.mimeType,
          status: 'ACTIVE',
          events: {
            create: {
              action: 'UPLOADED',
              actorId: user.id,
              details: `File uploaded: ${upload.value.name}`,
            },
          },
        },
        select: EVIDENCE_METADATA_SELECT,
      })
    })

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'vault.evidence_upload',
      entity: 'Evidence',
      entityId: evidence.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: {
        title: evidence.title,
        type: evidence.type,
        sizeBytes: evidence.sizeBytes,
        sha256: evidence.sha256,
      },
    })

    return ok({ evidence }, 201)
  })
}
