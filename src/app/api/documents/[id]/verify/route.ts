import { db } from '@/lib/db'
import { ok, fail, withUser, clientMeta } from '@/lib/api'
import { audit } from '@/lib/audit'
import { canAccessDocument, sha256Of } from '../../access'

// ---------------------------------------------------------------------------
// POST /api/documents/[id]/verify: recompute the SHA-256 of the stored bytes
// and compare it with the recorded fingerprint. Audited either way.
// ---------------------------------------------------------------------------

export async function POST(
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
      select: { id: true, name: true, sha256: true, data: true },
    })
    if (!document) {
      return fail('Document not found', 404, 'NOT_FOUND')
    }

    const actual = sha256Of(document.data)
    const expected = document.sha256
    const intact = actual === expected

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: intact ? 'vault.hash_verified' : 'vault.hash_mismatch',
      entity: 'Document',
      entityId: id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: { expected, actual, intact },
    })

    return ok({ intact, expected, actual })
  })
}
