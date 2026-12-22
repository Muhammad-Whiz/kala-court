import { NextRequest } from 'next/server'
import { z } from 'zod'
import { fail, ok, parseBody, withRole, clientMeta } from '@/lib/api'
import { db } from '@/lib/db'
import { audit } from '@/lib/audit'

const bodySchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED', 'DEACTIVATED']),
  reason: z.string().trim().max(500).optional(),
})

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withRole(['ADMIN'], async (user) => {
    const { id } = await params
    const body = await parseBody(request, bodySchema)

    if (id === user.id && body.status !== 'ACTIVE') {
      return fail('You cannot suspend or deactivate your own account', 400, 'BAD_REQUEST')
    }

    const target = await db.user.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, role: true, status: true },
    })
    if (!target) {
      return fail('User not found', 404, 'NOT_FOUND')
    }

    const updated = await db.user.update({
      where: { id },
      data: { status: body.status },
      select: { id: true, name: true, email: true, role: true, status: true, emailVerified: true, createdAt: true, lastLoginAt: true },
    })

    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'ADMIN_USER_STATUS_UPDATED',
      entity: 'User',
      entityId: id,
      ip: clientMeta(request).ip,
      userAgent: clientMeta(request).userAgent,
      metadata: {
        from: target.status,
        to: body.status,
        targetEmail: target.email,
        reason: body.reason ?? null,
      },
    })

    return ok({ user: updated })
  })
}
