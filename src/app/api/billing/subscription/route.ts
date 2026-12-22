import { ok, withUser } from '@/lib/api'
import { db } from '@/lib/db'
import { getEntitlements, parseLimits } from '@/lib/entitlements'

function parseStringArray(raw: string | null | undefined): string[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.map((item) => String(item)) : []
  } catch {
    return []
  }
}

function serializeInvoice(invoice: {
  id: string
  number: string
  type: string
  amount: number
  currency: string
  status: string
  issuedAt: Date
  dueDate: Date | null
  paidAt: Date | null
  lineItems: string
  notes: string | null
  subscriptionId: string | null
  payments: Array<{
    id: string
    amount: number
    currency: string
    method: string
    status: string
    reference: string | null
    createdAt: Date
  }>
}) {
  return {
    id: invoice.id,
    number: invoice.number,
    type: invoice.type,
    amount: invoice.amount,
    currency: invoice.currency,
    status: invoice.status,
    issuedAt: invoice.issuedAt,
    dueDate: invoice.dueDate,
    paidAt: invoice.paidAt,
    lineItems: parseStringArray(invoice.lineItems),
    notes: invoice.notes,
    subscriptionId: invoice.subscriptionId,
    payments: invoice.payments,
  }
}

export async function GET() {
  return withUser(async (user) => {
    const [subscription, entitlements, invoices] = await Promise.all([
      db.subscription.findUnique({
        where: { userId: user.id },
        include: { plan: true },
      }),
      getEntitlements(user.id),
      db.invoice.findMany({
        where: { userId: user.id },
        orderBy: { issuedAt: 'desc' },
        take: 50,
        include: { payments: { orderBy: { createdAt: 'desc' } } },
      }),
    ])

    // Plan audience for this account type. Lawyers and firm staff see
    // LAWYER plans, everyone else sees CLIENT plans.
    const audience = user.role === 'LAWYER' || user.role === 'FIRM_ADMIN' ? 'LAWYER' : 'CLIENT'

    return ok({
      audience,
      subscription: subscription
        ? {
            id: subscription.id,
            status: subscription.status,
            billingCycle: subscription.billingCycle,
            startedAt: subscription.startedAt,
            currentPeriodEnd: subscription.currentPeriodEnd,
            autoRenew: subscription.autoRenew,
            cancelledAt: subscription.cancelledAt,
            plan: {
              id: subscription.plan.id,
              key: subscription.plan.key,
              name: subscription.plan.name,
              audience: subscription.plan.audience,
              priceMonthly: subscription.plan.priceMonthly,
              currency: subscription.plan.currency,
              tagline: subscription.plan.tagline,
              features: parseStringArray(subscription.plan.features),
              limits: parseLimits(subscription.plan.limits),
            },
          }
        : null,
      entitlements,
      invoices: invoices.map(serializeInvoice),
    })
  })
}
