// Personal task board page.

import { AppShell } from '@/components/kala/app-shell'
import { requirePageUser } from '@/lib/auth'
import { TasksBoard } from '@/components/matters/tasks-board'

export const dynamic = 'force-dynamic'

export default async function TasksPage() {
  const user = await requirePageUser()

  return (
    <AppShell>
      <TasksBoard actorId={user.id} />
    </AppShell>
  )
}
