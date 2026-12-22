import { NextRequest } from 'next/server'
import { z } from 'zod'
import { fail, ok, parseBody, withUser, clientMeta } from '@/lib/api'
import { db } from '@/lib/db'
import { audit } from '@/lib/audit'
import { invoiceNumber } from '@/lib/ids'
import { parseLimits } from '@/lib/entitlements'

const HONEST_NOTICE =
  'Online payment is not connected yet. Your subscription is recorded as awaiting payment and the platform team confirms activation after receiving payment.'

const INVOICE_NOTES =
  'Payment provider not connected. Payable outside the platform until online payment is enabled.'

const bodySchema = z.object({
  planKey: z.string().trim().min(1, 'Plan is required'),
})

function audienceForRole(role: string): 'CLIENT' | 'LAWYER' {
  return role === 'LAWYER' || role === 'FIRM_ADMIN' ? 'LAWYER' : 'CLIENT'
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000)
}

export async function POST(request: NextRequest) {
  return withUser(async (user) => {
    const body = await parseBody(request, bodySchema)

    const existing = await db.subscription.findUnique({
      where: { userId: user.id },
      include: { plan: { select: { key: true, name: true } } },
    })
    if (!existing) {
      return fail('You do not have a subscription yet. Subscribe to a plan first.', 404, 'NOT_FOUND')
    }

    const plan = await db.subscriptionPlan.findUnique({ where: { key: body.planKey } })
    if (!plan || !plan.active) {
      return fail('This plan is not available', 404, 'NOT_FOUND')
    }

    const audience = audienceForRole(user.role)
    if (plan.audience !== audience) {
      return fail('This plan is not offered for your account type', 403, 'FORBIDDEN')
    }

    if (existing.planId === plan.id) {
      return fail('You are already on this plan', 400, 'BAD_REQUEST')
    }

    const wasActive = existing.status === 'ACTIVE'

    const subscription = await db.subscription.update({
      where: { id: existing.id },
      data: {
        planId: plan.id,
        status: 'PENDING_PAYMENT',
        // Resetting the period only makes sense when the old plan was active
        // and paid for. Otherwise the recorded period end is preserved.
        currentPeriodEnd: wasActive ? addDays(new Date(), 30) : existing.currentPeriodEnd,
        billingCycle: 'MONTHLY',
        autoRenew: true,
        cancelledAt: null,
      },
    })

    const invoice = await db.invoice.create({
      data: {
        number: invoiceNumber(),
        userId: user.id,
        subscriptionId: subscription.id,
        type: 'SUBSCRIPTION',
        amount: plan.priceMonthly,
        currency: plan.currency,
        status: 'ISSUED',
        lineItems: JSON.stringify([
          { description: `${plan.name} monthly subscription`, amount: plan.priceMonthly },
        ]),
        notes: INVOICE_NOTES,
      },
    })

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'BILLING_PLAN_CHANGED',
      entity: 'Subscription',
      entityId: subscription.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: {
        fromPlanKey: existing.plan.key,
        toPlanKey: plan.key,
        invoiceNumber: invoice.number,
        amount: plan.priceMonthly,
        currency: plan.currency,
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
      invoice: {
        id: invoice.id,
        number: invoice.number,
        amount: invoice.amount,
        currency: invoice.currency,
        status: invoice.status,
        type: invoice.type,
        issuedAt: invoice.issuedAt,
      },
      honestNotice: HONEST_NOTICE,
    })
  })
}
