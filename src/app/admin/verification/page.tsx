import { AdminShell } from '@/components/kala/admin-shell'
import { PageHeader } from '@/components/kala/page-header'
import { VerificationManager } from '@/components/admin/verification-manager'

export const metadata = { title: 'Verification' }

export default function AdminVerificationPage() {
  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <PageHeader
          eyebrow="Admin console"
          title="Verification queue"
          description="Review submitted credentials, bar details and supporting notes. Approving marks the lawyer profile VERIFIED and verifies all submitted credentials in one step."
        />
        <VerificationManager />
      </div>
    </AdminShell>
  )
}
