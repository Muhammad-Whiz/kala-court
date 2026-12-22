import { AdminShell } from '@/components/kala/admin-shell'
import { PageHeader } from '@/components/kala/page-header'
import { MattersManager } from '@/components/admin/matters-manager'

export const metadata = { title: 'Matters' }

export default function AdminMattersPage() {
  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <PageHeader
          eyebrow="Admin console"
          title="Matters"
          description="Read-only oversight of every matter on the platform. Operational changes belong to clients and their lawyers, not the console."
        />
        <MattersManager />
      </div>
    </AdminShell>
  )
}
