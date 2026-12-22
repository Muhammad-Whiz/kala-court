// Matters list page. Data is fetched client-side by MattersExplorer so filters,
// search and pagination stay interactive. Candidate clients for lawyer-created
// matters are loaded here from consultations and engagements.

import { AppShell } from '@/components/kala/app-shell'
import { requirePageUser } from '@/lib/auth'
import { db } from '@/lib/db'
import { MattersExplorer } from '@/components/matters/matters-explorer'
import type { UserOption, PracticeAreaOption } from '@/components/matters/types'

export const dynamic = 'force-dynamic'

export default async function MattersPage() {
  const user = await requirePageUser()
  const isLawyer = user.role === 'LAWYER' || user.role === 'FIRM_ADMIN'

  const [practiceAreas, clientOptions] = await Promise.all([
    db.practiceArea.findMany({
      where: { active: true },
      orderBy: { sortOrder: 'asc' },
      select: { key: true, name: true },
    }),
    isLawyer
      ? db.user.findMany({
          where: {
            OR: [
              {
                clientConsultations: {
                  some: { lawyerId: user.id, status: { in: ['ACCEPTED', 'COMPLETED'] } },
                },
              },
              {
                clientEngagements: {
                  some: {
                    lawyerId: user.id,
                    status: { in: ['ACTIVE', 'ACCEPTED', 'COMPLETED'] },
                  },
                },
              },
            ],
          },
          select: { id: true, name: true, email: true, role: true },
          orderBy: { name: 'asc' },
          take: 100,
        })
      : Promise.resolve<UserOption[]>([]),
  ])

  return (
    <AppShell>
      <MattersExplorer
        role={user.role}
        clientOptions={clientOptions as UserOption[]}
        practiceAreaOptions={practiceAreas as PracticeAreaOption[]}
      />
    </AppShell>
  )
}
