import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AppShell } from '@/components/kala/app-shell'
import { PageHeader } from '@/components/kala/page-header'
import { requirePageUser } from '@/lib/auth'
import { db } from '@/lib/db'
import { splitList } from '@/components/network/format-helpers'
import { ClientProfileForm } from '@/components/network/client-profile-form'
import { LawyerProfileForm } from '@/components/network/lawyer-profile-form'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Profile',
}

function parseAvailability(raw: string): Record<string, [string, string][]> {
  try {
    const parsed = JSON.parse(raw || '{}') as Record<string, [string, string][]>
    return typeof parsed === 'object' && parsed !== null ? parsed : {}
  } catch {
    return {}
  }
}

export default async function DashboardProfilePage() {
  const user = await requirePageUser()
  if (user.role === 'ADMIN') redirect('/admin')

  const account = await db.user.findUnique({
    where: { id: user.id },
    select: { name: true, phone: true, city: true, country: true },
  })

  if (user.role === 'CLIENT') {
    const clientProfile = await db.clientProfile.findUnique({ where: { userId: user.id } })
    return (
      <AppShell>
        <div className="flex flex-col gap-6">
          <PageHeader
            eyebrow="Your account"
            title="Personal profile"
            description="Keep your contact details current. Lawyers and the platform team use these when they reach you."
          />
          <div className="kc-card p-5 md:p-6">
            <ClientProfileForm
              initial={{
                name: account?.name ?? user.name,
                phone: account?.phone ?? '',
                city: account?.city ?? '',
                country: account?.country ?? 'Pakistan',
                nationality: clientProfile?.nationality ?? '',
                secondNationality: clientProfile?.secondNationality ?? '',
                address: clientProfile?.address ?? '',
                emergencyContactName: clientProfile?.emergencyContactName ?? '',
                emergencyContactPhone: clientProfile?.emergencyContactPhone ?? '',
              }}
            />
          </div>
        </div>
      </AppShell>
    )
  }

  const lawyerProfile = await db.lawyerProfile.findUnique({ where: { userId: user.id } })

  if (!lawyerProfile) {
    return (
      <AppShell>
        <div className="flex flex-col gap-6">
          <PageHeader
            eyebrow="Your account"
            title="Professional profile"
            description="No lawyer profile is linked to this account yet."
          />
          <div className="kc-panel px-4 py-3.5 text-sm text-ink-secondary">
            If you recently converted your account, wait a moment and refresh. Otherwise contact the
            platform team so a profile can be created for you.
          </div>
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <PageHeader
          eyebrow="Kala Network"
          title="Professional profile"
          description="Everything clients see on your public page, plus the verification workflow that gates your directory listing."
        />
        <LawyerProfileForm
          initial={{
            name: account?.name ?? user.name,
            phone: account?.phone ?? '',
            city: lawyerProfile.city ?? account?.city ?? '',
            country: lawyerProfile.country || account?.country || 'Pakistan',
            headline: lawyerProfile.headline ?? '',
            bio: lawyerProfile.bio ?? '',
            specializations: splitList(lawyerProfile.specializations),
            languages: splitList(lawyerProfile.languages),
            education: lawyerProfile.education ?? '',
            website: lawyerProfile.website ?? '',
            consultationFee: lawyerProfile.consultationFee,
            hourlyRate: lawyerProfile.hourlyRate,
            currency: lawyerProfile.currency,
            feeStructure: lawyerProfile.feeStructure,
            acceptConsultations: lawyerProfile.acceptConsultations,
            acceptingClients: lawyerProfile.acceptingClients,
            availability: parseAvailability(lawyerProfile.availability),
          }}
        />
      </div>
    </AppShell>
  )
}
