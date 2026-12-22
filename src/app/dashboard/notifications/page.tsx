// Notification centre page: full list view behind the header bell.

import { AppShell } from '@/components/kala/app-shell'
import { NotificationsCenter } from '@/components/notifications/notifications-center'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Notifications | Kala Court',
}

export default function NotificationsPage() {
  return (
    <AppShell>
      <NotificationsCenter />
    </AppShell>
  )
}
