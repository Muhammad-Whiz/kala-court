import { AdminShell } from '@/components/kala/admin-shell'
import { PageHeader } from '@/components/kala/page-header'
import { UsersManager } from '@/components/admin/users-manager'

export const metadata = { title: 'Users' }

export default function AdminUsersPage() {
  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <PageHeader
          eyebrow="Admin console"
          title="Users"
          description="Every account on the platform. Suspending or deactivating a user revokes access immediately and is recorded in the audit log with your reason."
        />
        <UsersManager />
      </div>
    </AdminShell>
  )
}
