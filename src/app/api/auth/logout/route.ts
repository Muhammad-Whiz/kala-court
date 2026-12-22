import { destroyCurrentSession, getSessionUser } from '@/lib/auth'
import { ok, clientMeta } from '@/lib/api'
import { audit } from '@/lib/audit'

export async function POST(request: Request) {
  const user = await getSessionUser()
  await destroyCurrentSession()
  if (user) {
    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'auth.logout',
      ip: meta.ip,
      userAgent: meta.userAgent,
    })
  }
  return ok({ signedOut: true })
}
