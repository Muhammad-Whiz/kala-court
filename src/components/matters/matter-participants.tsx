'use client'

// Participants tab: people connected to the matter beyond the client and
// lawyer. Managed by the lead lawyer via /api/matters/[id]/participants.

import { useCallback, useEffect, useState } from 'react'
import { ShieldCheck, UserPlus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { StatusBadge } from '@/components/kala/status-badge'
import { EmptyState } from '@/components/kala/empty-state'
import { apiGet, apiPost, apiDelete, ApiError, formatDate } from '@/lib/api-client'
import { useToast } from '@/hooks/use-toast'
import type { MatterDetailView, ParticipantView, UserOption } from './types'
import { canManageParticipants, isMatterArchived } from './matter-permissions'

// Roles a lead lawyer can hand out beyond the client and lead seats.
const ASSIGNABLE_ROLES = ['SUPPORTING_LAWYER', 'PARALEGAL', 'OBSERVER'] as const

const ROLE_LABELS: Record<string, string> = {
  CLIENT: 'Client',
  LEAD_LAWYER: 'Lead lawyer',
  SUPPORTING_LAWYER: 'Supporting lawyer',
  PARALEGAL: 'Paralegal',
  OBSERVER: 'Observer',
}

export function MatterParticipants({
  matterId,
  matter,
  actorId,
  candidates,
}: {
  matterId: string
  matter: MatterDetailView
  actorId: string
  candidates: UserOption[]
}) {
  const { toast } = useToast()
  const [participants, setParticipants] = useState<ParticipantView[] | null>(null)
  const [loadError, setLoadError] = useState(false)

  const [role, setRole] = useState('SUPPORTING_LAWYER')
  const [userId, setUserId] = useState('')
  const [pending, setPending] = useState(false)

  const canManage = canManageParticipants(matter, actorId) && !isMatterArchived(matter)

  const load = useCallback(async () => {
    setLoadError(false)
    try {
      const result = await apiGet<{ items: ParticipantView[] }>(
        `/api/matters/${matterId}/participants`
      )
      setParticipants(result.items)
    } catch (error) {
      setLoadError(true)
      const message = error instanceof ApiError ? error.message : 'Could not load participants'
      toast({ title: 'Could not load participants', description: message, variant: 'destructive' })
    }
  }, [matterId, toast])

  useEffect(() => {
    load()
  }, [load])

  async function addParticipant(event: React.FormEvent) {
    event.preventDefault()
    if (pending || !userId) return
    setPending(true)
    try {
      await apiPost(`/api/matters/${matterId}/participants`, { userId, role })
      toast({ title: 'Participant added' })
      setUserId('')
      setRole('SUPPORTING_LAWYER')
      await load()
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Could not add the participant'
      toast({ title: 'Could not add participant', description: message, variant: 'destructive' })
    } finally {
      setPending(false)
    }
  }

  async function removeParticipant(participant: ParticipantView) {
    try {
      await apiDelete(`/api/matters/${matterId}/participants?userId=${encodeURIComponent(participant.userId)}`)
      toast({ title: 'Participant removed' })
      await load()
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : 'Could not remove the participant'
      toast({ title: 'Could not remove participant', description: message, variant: 'destructive' })
    }
  }

  return (
    <section className="space-y-4">
      <p className="text-sm text-ink-secondary">
        People connected to the matter: counsel, support staff and observers. The client and the
        lawyer on record always have access.
      </p>

      {canManage ? (
        <form onSubmit={addParticipant} className="kc-card p-5">
          <p className="font-display text-base text-ink">Add a participant</p>
          {candidates.length === 0 ? (
            <p className="mt-3 rounded-lg border border-dashed border-hairline-strong bg-elevated px-3 py-2.5 text-xs text-ink-secondary">
              No connected people found yet. Participants can be added once they share a
              consultation or engagement with you.
            </p>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <div className="space-y-1.5">
                <Label htmlFor="participant-user">Person</Label>
                <Select value={userId} onValueChange={setUserId}>
                  <SelectTrigger id="participant-user" aria-label="Participant to add">
                    <SelectValue placeholder="Select a person" />
                  </SelectTrigger>
                  <SelectContent className="max-h-64 scroll-slim">
                    {candidates.map((candidate) => (
                      <SelectItem key={candidate.id} value={candidate.id}>
                        {candidate.name} ({candidate.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="participant-role">Role</Label>
                <Select value={role} onValueChange={setRole}>
                  <SelectTrigger id="participant-role" aria-label="Participant role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ASSIGNABLE_ROLES.map((value) => (
                      <SelectItem key={value} value={value}>
                        {ROLE_LABELS[value]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="rounded-full" disabled={pending || !userId}>
                <UserPlus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                {pending ? 'Adding...' : 'Add'}
              </Button>
            </div>
          )}
        </form>
      ) : null}

      {participants === null ? (
        <div className="space-y-3" aria-label="Loading participants">
          {Array.from({ length: 2 }).map((_, index) => (
            <div key={index} className="kc-card p-5">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="mt-2 h-3 w-1/4" />
            </div>
          ))}
        </div>
      ) : loadError ? (
        <EmptyState
          icon={ShieldCheck}
          title="Participants unavailable"
          description="The participant list could not be loaded. Check your connection and try again."
          action={
            <Button variant="outline" className="rounded-full" onClick={load}>
              Try again
            </Button>
          }
        />
      ) : participants.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No additional participants"
          description="Only the client and the lawyer on record are connected so far. Add paralegals, supporting counsel or observers here when the case needs more hands."
        />
      ) : (
        <ul className="kc-card divide-y divide-hairline">
          {participants.map((participant) => (
            <li key={participant.id} className="flex items-center justify-between gap-3 p-4 sm:p-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <p className="text-sm font-medium text-ink">{participant.user.name}</p>
                  <StatusBadge status={participant.role} />
                </div>
                <p className="mt-0.5 truncate text-xs text-ink-tertiary">
                  {participant.user.email}
                </p>
                <p className="tnum mt-0.5 text-xs text-ink-tertiary">
                  Added {formatDate(participant.addedAt)}
                </p>
              </div>
              {canManage ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full text-crimson hover:text-crimson"
                  onClick={() => removeParticipant(participant)}
                  aria-label={`Remove ${participant.user.name} from the matter`}
                >
                  <X className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  Remove
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
