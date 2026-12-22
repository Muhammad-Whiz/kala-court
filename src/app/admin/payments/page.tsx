import { AdminShell } from '@/components/kala/admin-shell'
import { PageHeader } from '@/components/kala/page-header'
import { PaymentsManager } from '@/components/admin/payments-manager'

export const metadata = { title: 'Payments' }

export default function AdminPaymentsPage() {
  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <PageHeader
          eyebrow="Admin console"
          title="Payments"
          description="Issued invoices and recorded payments. Nothing is marked completed automatically: every payment stays pending until a staff member confirms it."
        />
        <PaymentsManager />
      </div>
    </AdminShell>
  )
}
