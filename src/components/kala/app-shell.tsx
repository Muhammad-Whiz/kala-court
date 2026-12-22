import { redirect } from 'next/navigation'
import { getSessionUser } from '@/lib/auth'
import { getEntitlements } from '@/lib/entitlements'
import { DashboardShell } from '@/components/kala/dashboard-shell'

export async function AppShell({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser()
  if (!user) {
    redirect('/login?next=/dashboard')
  }
  if (user.role === 'ADMIN') {
    redirect('/admin')
  }

  const entitlements = await getEntitlements(user.id)

  return (
    <DashboardShell
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        emailVerified: user.emailVerified,
        planName: entitlements.planName,
        planKey: entitlements.planKey,
      }}
    >
      {children}
    </DashboardShell>
  )
}
