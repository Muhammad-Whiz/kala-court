import type { Metadata } from 'next'
import { AppShell } from '@/components/kala/app-shell'
import { PageHeader } from '@/components/kala/page-header'
import { requirePageRole } from '@/lib/auth'
import { ClientsView } from '@/components/network/clients-view'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Clients',
}

export default async function DashboardClientsPage() {
  await requirePageRole('LAWYER', 'FIRM_ADMIN')

  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <PageHeader
          eyebrow="Kala Network"
          title="Clients"
          description="Everyone who has consulted with you, hired you, or shares a matter. Contact details stay masked; move conversations to Messages."
        />
        <ClientsView />
      </div>
    </AppShell>
  )
}
