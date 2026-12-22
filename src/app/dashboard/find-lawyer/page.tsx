import type { Metadata } from 'next'
import { AppShell } from '@/components/kala/app-shell'
import { PageHeader } from '@/components/kala/page-header'
import { requirePageRole } from '@/lib/auth'
import { FindLawyerView } from '@/components/network/find-lawyer-view'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Find lawyers',
}

export default async function DashboardFindLawyerPage() {
  await requirePageRole('CLIENT')

  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <PageHeader
          eyebrow="Kala Network"
          title="Find lawyers"
          description="Every advocate here is bar-verified by the platform team. Request a consultation and track the response from your dashboard."
        />
        <FindLawyerView />
      </div>
    </AppShell>
  )
}
