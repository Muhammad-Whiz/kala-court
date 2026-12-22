import { AppShell } from '@/components/kala/app-shell'
import { PageHeader } from '@/components/kala/page-header'
import { requirePageUser } from '@/lib/auth'
import { Messenger } from '@/components/messaging/messenger'

export const dynamic = 'force-dynamic'

export default async function MessagesPage() {
  const user = await requirePageUser()

  return (
    <AppShell>
      <PageHeader
        eyebrow="Secure messaging"
        title="Messages"
        description="Confidential threads with the clients and lawyers you work with. Conversations stay inside Kala Court and are tied to your legal relationships."
      />
      <div className="mt-6">
        <Messenger currentUserId={user.id} />
      </div>
    </AppShell>
  )
}
