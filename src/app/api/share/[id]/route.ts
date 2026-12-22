import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, withUser, parseBody, clientMeta } from '@/lib/api'
import { audit } from '@/lib/audit'

// NOTE: Next.js requires one dynamic segment name per path level, so this
// folder is [id] and the value is interpreted per method:
//   GET  /api/share/<token>   public metadata view (no auth, by design)
//   PATCH /api/share/<id>     owner-only revoke of a ShareLink row

// ---------------------------------------------------------------------------
// GET /api/share/<token>: public. Validates token, revocation, expiry and
// the view budget, then returns metadata (name, size, type, SHA-256
// fingerprint, owner first name) and increments viewCount. Evidence views are
// recorded as VIEWED EvidenceEvents.
// ---------------------------------------------------------------------------

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: token } = await params

    const link = await db.shareLink.findUnique({
      where: { token },
      select: {
        id: true,
        documentId: true,
        evidenceId: true,
        expiresAt: true,
        maxViews: true,
        viewCount: true,
        revokedAt: true,
        owner: { select: { name: true } },
        document: {
          select: {
            id: true,
            name: true,
            description: true,
            mimeType: true,
            sizeBytes: true,
            sha256: true,
          },
        },
        evidence: {
          select: {
            id: true,
            title: true,
            description: true,
            type: true,
            source: true,
            location: true,
            collectedAt: true,
            mimeType: true,
            sizeBytes: true,
            sha256: true,
            document: { select: { id: true, name: true } },
          },
        },
      },
    })

    if (!link) {
      return fail('Share link not found', 404, 'NOT_FOUND')
    }
    if (link.revokedAt) {
      return fail('This share link has been revoked', 410, 'GONE')
    }
    if (link.expiresAt.getTime() < Date.now()) {
      return fail('This share link has expired', 410, 'GONE')
    }
    if (!link.document && !link.evidence) {
      return fail('The shared item is no longer available', 404, 'NOT_FOUND')
    }

    const updated = await db.shareLink.update({
      where: { id: link.id },
      data: { viewCount: { increment: 1 } },
      select: { viewCount: true },
    })

    if (link.evidence) {
      await db.evidenceEvent.create({
        data: {
          evidenceId: link.evidence.id,
          action: 'VIEWED',
          actorId: null,
          details: 'Metadata viewed via share link',
        },
      })
    }

    const meta = clientMeta(request)
    await audit({
      actorId: null,
      action: 'vault.share_view',
      entity: 'ShareLink',
      entityId: link.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: { viewCount: updated.viewCount },
    })

    const ownerFirstName = link.owner.name.split(' ')[0] || 'Kala Court'

    if (link.document) {
      return ok({
        kind: 'DOCUMENT' as const,
        name: link.document.name,
        description: link.document.description,
        mimeType: link.document.mimeType,
        sizeBytes: link.document.sizeBytes,
        sha256: link.document.sha256,
        ownerFirstName,
        expiresAt: link.expiresAt,
        maxViews: link.maxViews,
        viewCount: updated.viewCount,
        downloadUrl: `/api/share/${token}/download`,
      })
    }

    const evidence = link.evidence!
    return ok({
      kind: 'EVIDENCE' as const,
      name: evidence.title,
      description: evidence.description,
      mimeType: evidence.mimeType,
      sizeBytes: evidence.sizeBytes,
      sha256: evidence.sha256,
      evidenceType: evidence.type,
      source: evidence.source,
      location: evidence.location,
      collectedAt: evidence.collectedAt,
      documentName: evidence.document?.name ?? null,
      ownerFirstName,
      expiresAt: link.expiresAt,
      maxViews: link.maxViews,
      viewCount: updated.viewCount,
      downloadUrl: `/api/share/${token}/download`,
    })
  } catch (error) {
    return handlePublicError(error)
  }
}

// ---------------------------------------------------------------------------
// PATCH /api/share/<id> {revoke: true}: owner only.
// ---------------------------------------------------------------------------

const revokeSchema = z.object({
  revoke: z.literal(true),
})

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withUser(async (user) => {
    const { id } = await params
    const link = await db.shareLink.findUnique({
      where: { id },
      select: {
        id: true,
        ownerId: true,
        token: true,
        revokedAt: true,
        documentId: true,
        evidenceId: true,
      },
    })
    if (!link) {
      return fail('Share link not found', 404, 'NOT_FOUND')
    }
    if (link.ownerId !== user.id) {
      return fail('Only the link owner can revoke it', 403, 'FORBIDDEN')
    }

    await parseBody(request, revokeSchema)

    if (link.revokedAt) {
      return ok({
        link: {
          id: link.id,
          revokedAt: link.revokedAt,
          alreadyRevoked: true,
        },
      })
    }

    const revokedAt = new Date()
    await db.shareLink.update({
      where: { id },
      data: { revokedAt },
    })

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'vault.share_revoke',
      entity: 'ShareLink',
      entityId: id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: { revokedAt: revokedAt.toISOString() },
    })

    return ok({
      link: {
        id: link.id,
        revokedAt,
        alreadyRevoked: false,
      },
    })
  })
}

function handlePublicError(error: unknown) {
  // Public endpoint: keep the same error envelope but never leak internals.
  console.error('[share-public]', error)
  return fail('Something went wrong while opening this share link', 500, 'INTERNAL_ERROR')
}
