import { ok, withUser } from '@/lib/api'
import { getEntitlements } from '@/lib/entitlements'

export async function GET() {
  return withUser(async (user) => {
    const entitlements = await getEntitlements(user.id)
    return ok({
      used: entitlements.usage.aiQueriesThisMonth,
      limit: entitlements.limits.aiQueriesPerMonth,
      planName: entitlements.planName,
      planKey: entitlements.planKey,
    })
  })
}
