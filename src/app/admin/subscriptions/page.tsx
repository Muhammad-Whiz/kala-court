import { AdminShell } from '@/components/kala/admin-shell'
import { PageHeader } from '@/components/kala/page-header'
import { SubscriptionsManager } from '@/components/admin/subscriptions-manager'

export const metadata = { title: 'Subscriptions' }

export default function AdminSubscriptionsPage() {
  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <PageHeader
          eyebrow="Admin console"
          title="Subscriptions"
          description="Subscriptions stay PENDING_PAYMENT until staff confirm that payment arrived outside the platform. Activating here is the honest manual workflow until a payment gateway is connected."
        />
        <SubscriptionsManager />
      </div>
    </AdminShell>
  )
}
