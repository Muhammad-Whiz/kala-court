import { NextRequest } from 'next/server'
import { z } from 'zod'
import { fail, ok, parseBody, withRole, clientMeta } from '@/lib/api'
import { db } from '@/lib/db'
import { audit } from '@/lib/audit'
import { notify } from '@/lib/notifications'

const bodySchema = z.object({
  status: z.enum(['ACTIVE', 'CANCELLED', 'EXPIRED']),
})

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withRole(['ADMIN'], async (user) => {
    const { id } = await params
    const body = await parseBody(request, bodySchema)

    const subscription = await db.subscription.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true } },
        plan: { select: { key: true, name: true } },
      },
    })
    if (!subscription) {
      return fail('Subscription not found', 404, 'NOT_FOUND')
    }

    const updated = await db.subscription.update({
      where: { id },
      data: { status: body.status },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        plan: {
          select: { id: true, key: true, name: true, priceMonthly: true, currency: true },
        },
      },
    })

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'ADMIN_SUBSCRIPTION_STATUS_UPDATED',
      entity: 'Subscription',
      entityId: id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: {
        from: subscription.status,
        to: body.status,
        planKey: subscription.plan.key,
        userEmail: subscription.user.email,
      },
    })

    if (body.status === 'ACTIVE' && subscription.status !== 'ACTIVE') {
      await notify({
        userId: subscription.user.id,
        type: 'SUBSCRIPTION_ACTIVATED',
        title: 'Subscription activated',
        body: `Your ${subscription.plan.name} subscription is now active.`,
        link: '/dashboard/billing',
      })
    }

    return ok({ subscription: updated })
  })
}
