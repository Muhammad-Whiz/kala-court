// Matter room page. Loads the matter server-side with an access check and
// redirects to the matters list when the user has no access. The interactive
// tabs are client components that call the matters sub-APIs.

import { AppShell } from '@/components/kala/app-shell'
import { requirePageUser } from '@/lib/auth'
import { db } from '@/lib/db'
import { redirect } from 'next/navigation'
import { matterAccessWhere, serializeMatter } from '@/app/api/matters/_lib/matter-shared'
import { MatterRoom } from '@/components/matters/matter-room'
import type { UserOption, PracticeAreaOption } from '@/components/matters/types'

export const dynamic = 'force-dynamic'

export default async function MatterDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const user = await requirePageUser()

  const matter = await db.matter.findFirst({
    where: { id, ...matterAccessWhere(user.id) },
    include: {
      client: { select: { id: true, name: true, email: true, role: true } },
      lawyer: { select: { id: true, name: true, email: true, role: true } },
      practiceArea: { select: { id: true, key: true, name: true } },
      participants: {
        orderBy: { addedAt: 'asc' },
        include: {
          user: { select: { id: true, name: true, email: true, role: true } },
        },
      },
    },
  })

  if (!matter) {
    redirect('/dashboard/matters')
  }

  const [events, hearings, openDeadlines, openTasks, practiceAreas] = await Promise.all([
    db.caseEvent.count({ where: { matterId: matter.id } }),
    db.hearing.count({ where: { matterId: matter.id } }),
    db.deadline.count({ where: { matterId: matter.id, status: 'OPEN' } }),
    db.task.count({
      where: { matterId: matter.id, status: { in: ['TODO', 'IN_PROGRESS'] } },
    }),
    db.practiceArea.findMany({
      where: { active: true },
      orderBy: { sortOrder: 'asc' },
      select: { key: true, name: true },
    }),
  ])

  const isLead =
    matter.lawyerId === user.id ||
    matter.participants.some(
      (participant) => participant.userId === user.id && participant.role === 'LEAD_LAWYER'
    )

  // Candidate participants for the lead lawyer: users connected through an
  // accepted consultation or an active engagement with the lawyer on record.
  const participantIds = new Set(matter.participants.map((participant) => participant.userId))
  const connectedLawyerId = matter.lawyerId ?? user.id

  const foundCandidates = isLead
    ? await db.user.findMany({
        where: {
          id: { notIn: Array.from(participantIds) },
          OR: [
            {
              clientConsultations: {
                some: {
                  lawyerId: connectedLawyerId,
                  status: { in: ['ACCEPTED', 'COMPLETED'] },
                },
              },
            },
            {
              clientEngagements: {
                some: {
                  lawyerId: connectedLawyerId,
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
    : []

  const candidates: UserOption[] = [...foundCandidates]
  const clientUser = { id: matter.client.id, name: matter.client.name, email: matter.client.email, role: matter.client.role }
  if (isLead && !participantIds.has(clientUser.id) && !candidates.some((c) => c.id === clientUser.id)) {
    candidates.unshift(clientUser)
  }
  if (matter.lawyer && isLead && !participantIds.has(matter.lawyer.id) && !candidates.some((c) => c.id === matter.lawyer!.id)) {
    candidates.unshift({
      id: matter.lawyer.id,
      name: matter.lawyer.name,
      email: matter.lawyer.email,
      role: matter.lawyer.role,
    })
  }

  return (
    <AppShell>
      <MatterRoom
        actor={{ id: user.id, name: user.name, role: user.role }}
        matter={serializeMatter(matter)}
        counts={{ events, hearings, openDeadlines, openTasks }}
        practiceAreaOptions={practiceAreas as PracticeAreaOption[]}
        participantCandidates={candidates}
      />
    </AppShell>
  )
}
