import { AdminShell } from '@/components/kala/admin-shell'
import { PageHeader } from '@/components/kala/page-header'
import { LawyersManager } from '@/components/admin/lawyers-manager'

export const metadata = { title: 'Lawyers' }

export default function AdminLawyersPage() {
  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <PageHeader
          eyebrow="Admin console"
          title="Lawyers"
          description="Lawyer profiles with bar details, credentials and public ratings. Verification decisions are made in the Verification queue."
        />
        <LawyersManager />
      </div>
    </AdminShell>
  )
}
