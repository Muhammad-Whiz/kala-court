import type { Metadata } from 'next'
import { AppShell } from '@/components/kala/app-shell'
import { PageHeader } from '@/components/kala/page-header'
import { requirePageUser } from '@/lib/auth'
import { ConsultationsView } from '@/components/network/consultations-view'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Consultations',
}

export default async function DashboardConsultationsPage() {
  const user = await requirePageUser()
  const role = user.role === 'LAWYER' || user.role === 'FIRM_ADMIN' ? 'LAWYER' : 'CLIENT'

  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <PageHeader
          eyebrow="Kala Network"
          title={role === 'LAWYER' ? 'Consultation inbox' : 'My consultations'}
          description={
            role === 'LAWYER'
              ? 'Requests from clients across the verified directory. Accept, decline or complete them and keep notes for each session.'
              : 'Your consultation requests and the responses from lawyers, all in one place.'
          }
        />
        <ConsultationsView role={role} />
      </div>
    </AppShell>
  )
}
