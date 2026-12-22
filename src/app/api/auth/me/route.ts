import { getSessionUser } from '@/lib/auth'
import { ok } from '@/lib/api'
import { getEntitlements } from '@/lib/entitlements'
import { emailProviderStatus } from '@/lib/mailer'

export async function GET() {
  const user = await getSessionUser()
  if (!user) return ok({ user: null })

  const entitlements = await getEntitlements(user.id)
  return ok({
    user,
    entitlements,
    emailProvider: emailProviderStatus(),
  })
}
