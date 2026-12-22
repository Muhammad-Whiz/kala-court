import { AppShell } from '@/components/kala/app-shell'
import { PageHeader } from '@/components/kala/page-header'
import { requirePageUser } from '@/lib/auth'
import { CalendarClient } from '@/components/calendar/calendar-client'

export const dynamic = 'force-dynamic'

export default async function CalendarPage() {
  const user = await requirePageUser()

  return (
    <AppShell>
      <PageHeader
        eyebrow="Hearings, appointments and deadlines"
        title="Calendar"
        description="One unified view of court hearings, appointments and open deadlines across your matters."
      />
      <div className="mt-6">
        <CalendarClient />
      </div>
    </AppShell>
  )
}
