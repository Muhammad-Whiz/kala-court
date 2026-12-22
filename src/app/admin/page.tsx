import { AdminShell } from '@/components/kala/admin-shell'
import { PageHeader } from '@/components/kala/page-header'
import { OverviewDashboard } from '@/components/admin/overview-dashboard'

export const metadata = { title: 'Platform overview' }

export default function AdminOverviewPage() {
  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <PageHeader
          eyebrow="Admin console"
          title="Platform overview"
          description="Real counts for users, matters, lawyers and subscriptions. Nothing here is estimated: every number comes from live platform data."
        />
        <OverviewDashboard />
      </div>
    </AdminShell>
  )
}
