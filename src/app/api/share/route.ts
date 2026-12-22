import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, withUser, parseBody, clientMeta } from '@/lib/api'
import { audit } from '@/lib/audit'
import { shareToken } from '@/lib/ids'

// ---------------------------------------------------------------------------
// POST /api/share {documentId?|evidenceId?, expiresInHours (1-720), maxViews (1-100)}
// Owner only. Exactly one target. Returns the token; the public URL is
// /api/share/<token>.
// ---------------------------------------------------------------------------

const createSchema = z
  .object({
    documentId: z.string().min(1).optional(),
    evidenceId: z.string().min(1).optional(),
    expiresInHours: z.coerce.number().int().min(1).max(720),
    maxViews: z.coerce.number().int().min(1).max(100),
  })
  .refine(
    (body) =>
      Boolean(body.documentId) !== Boolean(body.evidenceId),
    { message: 'Provide exactly one of documentId or evidenceId' }
  )

export async function POST(request: Request) {
  return withUser(async (user) => {
    const body = await parseBody(request, createSchema)

    const expiresAt = new Date(Date.now() + body.expiresInHours * 3600 * 1000)
    const token = shareToken()

    if (body.documentId) {
      const document = await db.document.findUnique({
        where: { id: body.documentId },
        select: { id: true, ownerId: true, name: true },
      })
      if (!document) {
        return fail('Document not found', 404, 'NOT_FOUND')
      }
      if (document.ownerId !== user.id) {
        return fail(
          'Only the document owner can create a share link',
          403,
          'FORBIDDEN'
        )
      }

      const link = await db.shareLink.create({
        data: {
          ownerId: user.id,
          documentId: document.id,
          token,
          expiresAt,
          maxViews: body.maxViews,
        },
        select: {
          id: true,
          token: true,
          expiresAt: true,
          maxViews: true,
          viewCount: true,
          revokedAt: true,
          createdAt: true,
        },
      })

      const meta = clientMeta(request)
      await audit({
        actorId: user.id,
        actorEmail: user.email,
        action: 'vault.share_create',
        entity: 'ShareLink',
        entityId: link.id,
        ip: meta.ip,
        userAgent: meta.userAgent,
        metadata: {
          kind: 'DOCUMENT',
          documentId: document.id,
          name: document.name,
          expiresInHours: body.expiresInHours,
          maxViews: body.maxViews,
        },
      })

      return ok({ link }, 201)
    }

    if (body.evidenceId) {
      const evidence = await db.evidence.findUnique({
        where: { id: body.evidenceId },
        select: { id: true, ownerId: true, title: true },
      })
      if (!evidence) {
        return fail('Evidence not found', 404, 'NOT_FOUND')
      }
      if (evidence.ownerId !== user.id) {
        return fail(
          'Only the evidence owner can create a share link',
          403,
          'FORBIDDEN'
        )
      }

      const link = await db.shareLink.create({
        data: {
          ownerId: user.id,
          evidenceId: evidence.id,
          token,
          expiresAt,
          maxViews: body.maxViews,
        },
        select: {
          id: true,
          token: true,
          expiresAt: true,
          maxViews: true,
          viewCount: true,
          revokedAt: true,
          createdAt: true,
        },
      })

      await db.evidenceEvent.create({
        data: {
          evidenceId: evidence.id,
          action: 'SHARED',
          actorId: user.id,
          details: `Share link created, expires ${expiresAt.toISOString()}, max ${body.maxViews} views`,
        },
      })

      const meta = clientMeta(request)
      await audit({
        actorId: user.id,
        actorEmail: user.email,
        action: 'vault.share_create',
        entity: 'ShareLink',
        entityId: link.id,
        ip: meta.ip,
        userAgent: meta.userAgent,
        metadata: {
          kind: 'EVIDENCE',
          evidenceId: evidence.id,
          title: evidence.title,
          expiresInHours: body.expiresInHours,
          maxViews: body.maxViews,
        },
      })

      return ok({ link }, 201)
    }

    return fail('Provide exactly one of documentId or evidenceId', 422, 'VALIDATION_ERROR')
  })
}

// ---------------------------------------------------------------------------
// GET /api/share: the caller's links with a computed status.
// ---------------------------------------------------------------------------

export async function GET() {
  return withUser(async (user) => {
    const links = await db.shareLink.findMany({
      where: { ownerId: user.id },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        token: true,
        documentId: true,
        evidenceId: true,
        expiresAt: true,
        maxViews: true,
        viewCount: true,
        revokedAt: true,
        createdAt: true,
        document: {
          select: { id: true, name: true, mimeType: true, sizeBytes: true },
        },
        evidence: {
          select: { id: true, title: true, type: true, mimeType: true, sizeBytes: true },
        },
      },
      take: 200,
    })

    const now = Date.now()
    return ok({
      links: links.map((link) => ({
        ...link,
        status: link.revokedAt
          ? 'REVOKED'
          : link.expiresAt.getTime() < now
            ? 'EXPIRED'
            : link.viewCount >= link.maxViews
              ? 'EXHAUSTED'
              : 'ACTIVE',
      })),
    })
  })
}
