import { AppShell } from '@/components/kala/app-shell'
import { PageHeader } from '@/components/kala/page-header'
import { BillingManager } from '@/components/billing/billing-manager'
import TimeTracker from '@/components/billing/time-tracker'
import { requirePageUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Plan and billing' }

export default async function BillingPage() {
  const user = await requirePageUser()
  const isLawyer = user.role === 'LAWYER' || user.role === 'FIRM_ADMIN'

  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <PageHeader
          eyebrow="Billing"
          title="Plan and billing"
          description="Manage your subscription, track usage against plan limits and review invoices. Online payment is not connected yet, so the platform team confirms activation manually after receiving payment."
        />
        <BillingManager />
        {isLawyer ? <TimeTracker /> : null}
      </div>
    </AppShell>
  )
}
