import { AppShell } from '@/components/kala/app-shell'
import { requirePageUser } from '@/lib/auth'
import SettingsPanels from '@/components/settings/settings-panels'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Settings' }

export default async function SettingsPage() {
  const user = await requirePageUser()

  return (
    <AppShell>
      <SettingsPanels
        user={{
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          mfaEnabled: user.mfaEnabled,
          emailVerified: user.emailVerified,
        }}
      />
    </AppShell>
  )
}
