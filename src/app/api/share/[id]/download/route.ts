import { db } from '@/lib/db'
import { fail, clientMeta } from '@/lib/api'
import { audit } from '@/lib/audit'
import { contentDisposition } from '../../../documents/access'

// ---------------------------------------------------------------------------
// GET /api/share/<token>/download: public, no auth by design. Same validation
// as the metadata view, plus the view budget rule: a download is allowed only
// while viewCount < maxViews. Every metadata view consumes one view, so the
// owner controls the number of opens.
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
    if (link.viewCount >= link.maxViews) {
      return fail(
        'The view limit for this link has been reached. Ask the owner for a new link.',
        403,
        'FORBIDDEN'
      )
    }

    if (link.documentId) {
      const document = await db.document.findUnique({
        where: { id: link.documentId },
        select: { name: true, mimeType: true, sizeBytes: true, data: true },
      })
      if (!document) {
        return fail('The shared file is no longer available', 404, 'NOT_FOUND')
      }

      const meta = clientMeta(request)
      await audit({
        actorId: null,
        action: 'vault.share_download',
        entity: 'ShareLink',
        entityId: link.id,
        ip: meta.ip,
        userAgent: meta.userAgent,
        metadata: { kind: 'DOCUMENT', name: document.name },
      })

      return new Response(new Uint8Array(document.data), {
        headers: {
          'Content-Type': document.mimeType,
          'Content-Length': String(document.sizeBytes),
          'Content-Disposition': contentDisposition(document.name),
          'Cache-Control': 'private, no-store',
        },
      })
    }

    if (link.evidenceId) {
      const evidence = await db.evidence.findUnique({
        where: { id: link.evidenceId },
        select: {
          title: true,
          document: {
            select: { name: true, mimeType: true, sizeBytes: true, data: true },
          },
        },
      })
      if (!evidence || !evidence.document) {
        return fail('The shared file is no longer available', 404, 'NOT_FOUND')
      }
      const file = evidence.document

      const meta = clientMeta(request)
      await audit({
        actorId: null,
        action: 'vault.share_download',
        entity: 'ShareLink',
        entityId: link.id,
        ip: meta.ip,
        userAgent: meta.userAgent,
        metadata: { kind: 'EVIDENCE', title: evidence.title },
      })

      return new Response(new Uint8Array(file.data), {
        headers: {
          'Content-Type': file.mimeType,
          'Content-Length': String(file.sizeBytes),
          'Content-Disposition': contentDisposition(file.name),
          'Cache-Control': 'private, no-store',
        },
      })
    }

    return fail('The shared item is no longer available', 404, 'NOT_FOUND')
  } catch (error) {
    console.error('[share-download]', error)
    return fail(
      'Something went wrong while downloading this file',
      500,
      'INTERNAL_ERROR'
    )
  }
}
