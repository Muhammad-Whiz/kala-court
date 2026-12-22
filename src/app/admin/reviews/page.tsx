import { AdminShell } from '@/components/kala/admin-shell'
import { PageHeader } from '@/components/kala/page-header'
import { ReviewsManager } from '@/components/admin/reviews-manager'

export const metadata = { title: 'Review moderation' }

export default function AdminReviewsPage() {
  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <PageHeader
          eyebrow="Admin console"
          title="Review moderation"
          description="Client reviews of lawyers. Publishing a review recalculates the lawyer rating from published reviews only, and every decision is recorded in the audit log."
        />
        <ReviewsManager />
      </div>
    </AdminShell>
  )
}
