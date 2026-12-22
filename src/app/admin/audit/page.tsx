import { AdminShell } from '@/components/kala/admin-shell'
import { PageHeader } from '@/components/kala/page-header'
import { AuditManager } from '@/components/admin/audit-manager'

export const metadata = { title: 'Audit log' }

export default function AdminAuditPage() {
  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <PageHeader
          eyebrow="Admin console"
          title="Audit log"
          description="Every administrative and billing action with actor, entity and metadata. Filter by action text or actor email."
        />
        <AuditManager />
      </div>
    </AdminShell>
  )
}
