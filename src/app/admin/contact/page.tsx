import { AdminShell } from '@/components/kala/admin-shell'
import { PageHeader } from '@/components/kala/page-header'
import { ContactManager } from '@/components/admin/contact-manager'

export const metadata = { title: 'Contact messages' }

export default function AdminContactPage() {
  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <PageHeader
          eyebrow="Admin console"
          title="Contact messages"
          description="Messages from the public contact form. Track each one from NEW through IN_REVIEW to RESOLVED."
        />
        <ContactManager />
      </div>
    </AdminShell>
  )
}
