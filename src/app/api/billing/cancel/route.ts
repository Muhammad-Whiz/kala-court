import { NextRequest } from 'next/server'
import { fail, ok, withUser, clientMeta } from '@/lib/api'
import { db } from '@/lib/db'
import { audit } from '@/lib/audit'
import { parseLimits } from '@/lib/entitlements'

const CANCEL_NOTICE =
  'Your subscription is cancelled. Plan benefits remain available until the end of the current billing period, then your account moves to the Free plan.'

export async function POST(request: NextRequest) {
  return withUser(async (user) => {
    const existing = await db.subscription.findUnique({
      where: { userId: user.id },
      include: { plan: { select: { key: true, name: true } } },
    })
    if (!existing) {
      return fail('You do not have a subscription to cancel', 404, 'NOT_FOUND')
    }
    if (existing.status === 'CANCELLED') {
      return fail('Your subscription is already cancelled', 400, 'BAD_REQUEST')
    }

    const subscription = await db.subscription.update({
      where: { id: existing.id },
      data: {
        status: 'CANCELLED',
        autoRenew: false,
        cancelledAt: new Date(),
      },
    })

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'BILLING_SUBSCRIPTION_CANCELLED',
      entity: 'Subscription',
      entityId: subscription.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: {
        planKey: existing.plan.key,
        periodEnd: subscription.currentPeriodEnd,
      },
    })

    const full = await db.subscription.findUnique({
      where: { id: subscription.id },
      include: { plan: true },
    })

    return ok({
      subscription: full
        ? {
            id: full.id,
            status: full.status,
            billingCycle: full.billingCycle,
            startedAt: full.startedAt,
            currentPeriodEnd: full.currentPeriodEnd,
            autoRenew: full.autoRenew,
            cancelledAt: full.cancelledAt,
            plan: {
              id: full.plan.id,
              key: full.plan.key,
              name: full.plan.name,
              audience: full.plan.audience,
              priceMonthly: full.plan.priceMonthly,
              currency: full.plan.currency,
              tagline: full.plan.tagline,
              features: [] as string[],
              limits: parseLimits(full.plan.limits),
            },
          }
        : null,
      honestNotice: CANCEL_NOTICE,
    })
  })
}
