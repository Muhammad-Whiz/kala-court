import { ok, handleApiError } from '@/lib/api'
import { db } from '@/lib/db'
import { parseLimits } from '@/lib/entitlements'

// Public endpoint: returns the active plans grouped by audience.
// Authentication is optional. Reading plan pricing is not sensitive data.
export async function GET() {
  try {
    const plans = await db.subscriptionPlan.findMany({
      where: { active: true },
      orderBy: [{ audience: 'asc' }, { sortOrder: 'asc' }],
    })

    return ok({
      plans: plans.map((plan) => ({
        id: plan.id,
        key: plan.key,
        name: plan.name,
        audience: plan.audience,
        priceMonthly: plan.priceMonthly,
        currency: plan.currency,
        tagline: plan.tagline,
        features: parseStringArray(plan.features),
        limits: parseLimits(plan.limits),
      })),
    })
  } catch (error) {
    return handleApiError(error)
  }
}

function parseStringArray(raw: string | null | undefined): string[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.map((item) => String(item)) : []
  } catch {
    return []
  }
}
