'use client'

// Matter room: the tabbed workspace for a single matter.

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/kala/page-header'
import { StatusBadge } from '@/components/kala/status-badge'
import type {
  MatterDetailView,
  MatterCounts,
  UserOption,
  PracticeAreaOption,
} from './types'
import { MatterOverview } from './matter-overview'
import { MatterTimeline } from './matter-timeline'
import { MatterHearings } from './matter-hearings'
import { MatterDeadlines } from './matter-deadlines'
import { MatterTasks } from './matter-tasks'
import { MatterParticipants } from './matter-participants'

export function MatterRoom({
  actor,
  matter,
  counts,
  practiceAreaOptions,
  participantCandidates,
}: {
  actor: { id: string; name: string; role: string }
  matter: MatterDetailView
  counts: MatterCounts
  practiceAreaOptions: PracticeAreaOption[]
  participantCandidates: UserOption[]
}) {
  const router = useRouter()
  const [status, setStatus] = useState('overview')

  const refresh = () => router.refresh()

  return (
    <div className="space-y-6">
      <div>
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="-ml-2 rounded-full text-ink-secondary hover:text-ink"
        >
          <Link href="/dashboard/matters">
            <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden="true" />
            All matters
          </Link>
        </Button>

        <PageHeader
          eyebrow={matter.reference}
          title={matter.title}
          description={matter.description ?? undefined}
          className="mt-2"
          actions={<StatusBadge status={matter.status} className="text-xs" />}
        />
      </div>

      <Tabs value={status} onValueChange={setStatus}>
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1">
          <TabsTrigger value="overview" className="shrink-0">Overview</TabsTrigger>
          <TabsTrigger value="timeline" className="shrink-0">Timeline</TabsTrigger>
          <TabsTrigger value="hearings" className="shrink-0">Hearings</TabsTrigger>
          <TabsTrigger value="deadlines" className="shrink-0">Deadlines</TabsTrigger>
          <TabsTrigger value="tasks" className="shrink-0">Tasks</TabsTrigger>
          <TabsTrigger value="participants" className="shrink-0">Participants</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-6">
          <MatterOverview
            actor={actor}
            matter={matter}
            counts={counts}
            practiceAreaOptions={practiceAreaOptions}
            onChanged={refresh}
          />
        </TabsContent>

        <TabsContent value="timeline" className="mt-6">
          <MatterTimeline matterId={matter.id} canWrite={true} />
        </TabsContent>

        <TabsContent value="hearings" className="mt-6">
          <MatterHearings matterId={matter.id} matter={matter} actorId={actor.id} />
        </TabsContent>

        <TabsContent value="deadlines" className="mt-6">
          <MatterDeadlines matterId={matter.id} matter={matter} actorId={actor.id} />
        </TabsContent>

        <TabsContent value="tasks" className="mt-6">
          <MatterTasks matterId={matter.id} matter={matter} actorId={actor.id} />
        </TabsContent>

        <TabsContent value="participants" className="mt-6">
          <MatterParticipants
            matterId={matter.id}
            matter={matter}
            actorId={actor.id}
            candidates={participantCandidates}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
