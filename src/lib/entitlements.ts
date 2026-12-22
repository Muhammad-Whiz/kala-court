import 'server-only'
import { db } from './db'
import { startOfMonth } from 'date-fns'

export interface PlanLimits {
  matters: number
  aiQueriesPerMonth: number
  storageMb: number
  documents: number
  collaborators: number
}

export const FREE_LIMITS: PlanLimits = {
  matters: 1,
  aiQueriesPerMonth: 10,
  storageMb: 100,
  documents: 10,
  collaborators: 1,
}

export interface Entitlements {
  planKey: string
  planName: string
  status: string
  limits: PlanLimits
  usage: {
    matters: number
    aiQueriesThisMonth: number
    storageMb: number
    documents: number
  }
}

export function parseLimits(raw: string | null | undefined): PlanLimits {
  if (!raw) return FREE_LIMITS
  try {
    const parsed = JSON.parse(raw)
    return {
      matters: Number(parsed.matters ?? FREE_LIMITS.matters),
      aiQueriesPerMonth: Number(parsed.aiQueriesPerMonth ?? FREE_LIMITS.aiQueriesPerMonth),
      storageMb: Number(parsed.storageMb ?? FREE_LIMITS.storageMb),
      documents: Number(parsed.documents ?? FREE_LIMITS.documents),
      collaborators: Number(parsed.collaborators ?? FREE_LIMITS.collaborators),
    }
  } catch {
    return FREE_LIMITS
  }
}

export async function getEntitlements(userId: string): Promise<Entitlements> {
  const subscription = await db.subscription.findUnique({
    where: { userId },
    include: { plan: true },
  })

  const monthStart = startOfMonth(new Date())

  const [matters, documentsAgg, aiQueriesThisMonth] = await Promise.all([
    db.matter.count({ where: { clientId: userId, status: { notIn: ['ARCHIVED'] } } }),
    db.document.aggregate({
      where: { ownerId: userId, status: 'ACTIVE' },
      _count: { id: true },
      _sum: { sizeBytes: true },
    }),
    db.aiUsage.count({
      where: { userId, createdAt: { gte: monthStart } },
    }),
  ])

  const storageMb = Math.ceil((documentsAgg._sum.sizeBytes ?? 0) / (1024 * 1024))

  // Plan entitlements apply only while a subscription is active. A cancelled
  // subscription keeps its plan benefits until the end of the paid period,
  // then falls back to the free tier. Pending payment is not yet entitled.
  const eligible =
    subscription &&
    (subscription.status === 'ACTIVE' ||
      (subscription.status === 'CANCELLED' && subscription.currentPeriodEnd > new Date()))

  if (!subscription || !eligible) {
    return {
      planKey: 'FREE',
      planName: subscription && subscription.status === 'PENDING_PAYMENT' ? `${subscription.plan.name} (awaiting payment)` : 'Free',
      status: subscription?.status ?? 'ACTIVE',
      limits: FREE_LIMITS,
      usage: {
        matters,
        aiQueriesThisMonth,
        storageMb,
        documents: documentsAgg._count.id,
      },
    }
  }

  return {
    planKey: subscription.plan.key,
    planName: subscription.plan.name,
    status: subscription.status,
    limits: parseLimits(subscription.plan.limits),
    usage: {
      matters,
      aiQueriesThisMonth,
      storageMb,
      documents: documentsAgg._count.id,
    },
  }
}

export interface QuotaCheck {
  allowed: boolean
  reason?: string
}

export function checkQuota(
  entitlements: Entitlements,
  resource: 'matters' | 'aiQueries' | 'storageMb' | 'documents',
  requested = 1
): QuotaCheck {
  const { limits, usage } = entitlements
  switch (resource) {
    case 'matters':
      if (usage.matters >= limits.matters) {
        return {
          allowed: false,
          reason: `Your ${entitlements.planName} plan allows ${limits.matters} active matter${limits.matters === 1 ? '' : 's'}. Upgrade your plan or archive a matter to continue.`,
        }
      }
      return { allowed: true }
    case 'documents':
      if (usage.documents + requested > limits.documents) {
        return {
          allowed: false,
          reason: `Your ${entitlements.planName} plan allows ${limits.documents} stored documents. Upgrade your plan to store more.`,
        }
      }
      return { allowed: true }
    case 'storageMb':
      if (usage.storageMb + requested > limits.storageMb) {
        return {
          allowed: false,
          reason: `Storage limit reached. Your ${entitlements.planName} plan includes ${limits.storageMb} MB. Upgrade your plan or free up space.`,
        }
      }
      return { allowed: true }
    case 'aiQueries':
      if (usage.aiQueriesThisMonth >= limits.aiQueriesPerMonth) {
        return {
          allowed: false,
          reason: `You have used all ${limits.aiQueriesPerMonth} AI queries included in your ${entitlements.planName} plan this month. Upgrade your plan for more queries.`,
        }
      }
      return { allowed: true }
    default:
      return { allowed: true }
  }
}
