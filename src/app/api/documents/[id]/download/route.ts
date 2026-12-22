import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { fail, withUser, clientMeta } from '@/lib/api'
import { audit } from '@/lib/audit'
import { canAccessDocument, contentDisposition } from '../../access'

// ---------------------------------------------------------------------------
// GET /api/documents/[id]/download: serves the stored bytes as an attachment.
// Access-checked (owner or matter participant) and audited.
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
      select: { id: true, name: true, mimeType: true, sizeBytes: true, data: true },
    })
    if (!document) {
      return fail('Document not found', 404, 'NOT_FOUND')
    }

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'vault.document_download',
      entity: 'Document',
      entityId: id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: { name: document.name, sizeBytes: document.sizeBytes },
    })

    return new NextResponse(new Uint8Array(document.data), {
      headers: {
        'Content-Type': document.mimeType,
        'Content-Length': String(document.sizeBytes),
        'Content-Disposition': contentDisposition(document.name),
        'Cache-Control': 'private, no-store',
      },
    })
  })
}
