import { NextRequest } from 'next/server'
import { z } from 'zod'
import { fail, ok, parseBody, withRole, clientMeta } from '@/lib/api'
import { db } from '@/lib/db'
import { audit } from '@/lib/audit'

const bodySchema = z.object({
  status: z.enum(['IN_REVIEW', 'RESOLVED']),
})

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withRole(['ADMIN'], async (user) => {
    const { id } = await params
    const body = await parseBody(request, bodySchema)

    const message = await db.contactMessage.findUnique({ where: { id } })
    if (!message) {
      return fail('Contact message not found', 404, 'NOT_FOUND')
    }

    const updated = await db.contactMessage.update({
      where: { id },
      data: { status: body.status },
    })

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'ADMIN_CONTACT_STATUS_UPDATED',
      entity: 'ContactMessage',
      entityId: id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: {
        from: message.status,
        to: body.status,
        senderEmail: message.email,
        subject: message.subject,
      },
    })

    return ok({ message: updated })
  })
}
