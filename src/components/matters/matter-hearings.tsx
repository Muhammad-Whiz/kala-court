'use client'

// Hearings tab: schedule, update and remove hearings via
// /api/matters/[id]/hearings and /api/hearings/[id].

import { useCallback, useEffect, useState } from 'react'
import { CalendarPlus, Gavel, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { StatusBadge } from '@/components/kala/status-badge'
import { EmptyState } from '@/components/kala/empty-state'
import { apiGet, apiPost, apiPatch, apiDelete, ApiError, formatDateTime } from '@/lib/api-client'
import { useToast } from '@/hooks/use-toast'
import type { HearingView, MatterDetailView } from './types'
import { canManageCase, isMatterArchived } from './matter-permissions'

// Hearing statuses mirror the values stored by the API.
const HEARING_STATUSES = ['SCHEDULED', 'HELD', 'ADJOURNED', 'CANCELLED'] as const

const HEARING_STATUS_LABELS: Record<string, string> = {
  SCHEDULED: 'Scheduled',
  HELD: 'Held',
  ADJOURNED: 'Adjourned',
  CANCELLED: 'Cancelled',
}

export function MatterHearings({
  matterId,
  matter,
  actorId,
}: {
  matterId: string
  matter: MatterDetailView
  actorId: string
}) {
  const { toast } = useToast()
  const [hearings, setHearings] = useState<HearingView[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [editing, setEditing] = useState<HearingView | null>(null)

  const canManage = canManageCase(matter, actorId) && !isMatterArchived(matter)

  const load = useCallback(async () => {
    setLoadError(false)
    try {
      const result = await apiGet<{ items: HearingView[] }>(
        `/api/matters/${matterId}/hearings`
      )
      setHearings(result.items)
    } catch (error) {
      setLoadError(true)
      const message = error instanceof ApiError ? error.message : 'Could not load hearings'
      toast({ title: 'Could not load hearings', description: message, variant: 'destructive' })
    }
  }, [matterId, toast])

  useEffect(() => {
    const timer = setTimeout(load, 0)
    return () => clearTimeout(timer)
  }, [load])

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-secondary">
          Court dates and what came out of them, kept with the matter.
        </p>
        {canManage ? (
          <Button size="sm" className="rounded-full" onClick={() => setAddOpen(true)}>
            <CalendarPlus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Schedule hearing
          </Button>
        ) : null}
      </div>

      {hearings === null ? (
        <div className="space-y-3" aria-label="Loading hearings">
          {Array.from({ length: 2 }).map((_, index) => (
            <div key={index} className="kc-card p-5">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="mt-2 h-3 w-1/2" />
              <Skeleton className="mt-2 h-3 w-1/4" />
            </div>
          ))}
        </div>
      ) : loadError ? (
        <EmptyState
          icon={Gavel}
          title="Hearings unavailable"
          description="The hearing list could not be loaded. Check your connection and try again."
          action={
            <Button variant="outline" className="rounded-full" onClick={load}>
              Try again
            </Button>
          }
        />
      ) : hearings.length === 0 ? (
        <EmptyState
          icon={Gavel}
          title="No hearings yet"
          description={
            canManage
              ? 'Schedule the first hearing with its date, court and judge. Everyone on the matter sees it.'
              : 'No hearings have been scheduled for this matter yet. Your lawyer will add court dates here.'
          }
          action={
            canManage ? (
              <Button className="rounded-full" onClick={() => setAddOpen(true)}>
                Schedule the first hearing
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="space-y-3">
          {hearings.map((hearing) => (
            <li key={hearing.id} className="kc-card p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <p className="text-sm font-medium text-ink">{hearing.title}</p>
                    <StatusBadge status={hearing.status} />
                  </div>
                  <p className="tnum mt-1 text-xs text-ink-tertiary">
                    {formatDateTime(hearing.hearingDate)}
                  </p>
                  <p className="mt-1 text-xs text-ink-secondary">
                    {[hearing.courtName ?? 'Court not set', hearing.judge ? `Judge: ${hearing.judge}` : null]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  {hearing.outcome ? (
                    <p className="mt-2 text-sm text-ink-secondary">
                      <span className="font-medium text-ink">Outcome: </span>
                      {hearing.outcome}
                    </p>
                  ) : null}
                  {hearing.notes ? (
                    <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-ink-tertiary">
                      {hearing.notes}
                    </p>
                  ) : null}
                </div>
                {canManage ? (
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-full"
                      onClick={() => setEditing(hearing)}
                    >
                      <Pencil className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-full text-crimson hover:text-crimson"
                          aria-label={`Delete hearing ${hearing.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle className="font-display text-ink">
                            Delete this hearing?
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            {hearing.title} on {formatDateTime(hearing.hearingDate)} will be
                            removed from the matter record. This cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            className="rounded-full bg-crimson text-white hover:bg-crimson/90"
                            onClick={async (event) => {
                              event.preventDefault()
                              try {
                                await apiDelete(`/api/hearings/${hearing.id}`)
                                toast({ title: 'Hearing deleted' })
                                await load()
                              } catch (error) {
                                const message =
                                  error instanceof ApiError
                                    ? error.message
                                    : 'Could not delete the hearing'
                                toast({
                                  title: 'Could not delete hearing',
                                  description: message,
                                  variant: 'destructive',
                                })
                              }
                            }}
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}

      {canManage ? (
        <>
          <AddHearingDialog
            open={addOpen}
            onOpenChange={setAddOpen}
            matter={matter}
            onSaved={load}
          />
          {editing ? (
            <EditHearingDialog
              hearing={editing}
              onClose={() => setEditing(null)}
              onSaved={load}
            />
          ) : null}
        </>
      ) : null}
    </section>
  )
}

function AddHearingDialog({
  open,
  onOpenChange,
  matter,
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  matter: MatterDetailView
  onSaved: () => void
}) {
  const { toast } = useToast()
  const [pending, setPending] = useState(false)
  const [title, setTitle] = useState('')
  const [courtName, setCourtName] = useState(matter.courtName ?? '')
  const [judge, setJudge] = useState('')
  const [hearingDate, setHearingDate] = useState('')

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    try {
      await apiPost(`/api/matters/${matter.id}/hearings`, {
        title: title.trim(),
        courtName: courtName.trim() || undefined,
        judge: judge.trim() || undefined,
        hearingDate,
      })
      toast({ title: 'Hearing scheduled' })
      setTitle('')
      setJudge('')
      setHearingDate('')
      onOpenChange(false)
      onSaved()
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Could not schedule the hearing'
      toast({ title: 'Could not schedule hearing', description: message, variant: 'destructive' })
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!pending) onOpenChange(next)
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto scroll-slim sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-xl text-ink">Schedule hearing</DialogTitle>
          <DialogDescription>
            The date, court and judge are shown to everyone on the matter.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="hearing-title">Title</Label>
            <Input
              id="hearing-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. First appearance before the court"
              required
              maxLength={160}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="hearing-date">Date and time</Label>
            <Input
              id="hearing-date"
              type="datetime-local"
              value={hearingDate}
              onChange={(event) => setHearingDate(event.target.value)}
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="hearing-court">Court</Label>
              <Input
                id="hearing-court"
                value={courtName}
                onChange={(event) => setCourtName(event.target.value)}
                maxLength={160}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="hearing-judge">Judge</Label>
              <Input
                id="hearing-judge"
                value={judge}
                onChange={(event) => setJudge(event.target.value)}
                maxLength={120}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="rounded-full"
              onClick={() => onOpenChange(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="submit" className="rounded-full" disabled={pending}>
              {pending ? 'Scheduling...' : 'Schedule hearing'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function EditHearingDialog({
  hearing,
  onClose,
  onSaved,
}: {
  hearing: HearingView
  onClose: () => void
  onSaved: () => void
}) {
  const { toast } = useToast()
  const [pending, setPending] = useState(false)
  const [status, setStatus] = useState(hearing.status)
  const [hearingDate, setHearingDate] = useState(toLocalInputValue(hearing.hearingDate))
  const [outcome, setOutcome] = useState(hearing.outcome ?? '')
  const [notes, setNotes] = useState(hearing.notes ?? '')

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    try {
      await apiPatch(`/api/hearings/${hearing.id}`, {
        status,
        hearingDate: hearingDate || undefined,
        outcome: outcome.trim(),
        notes: notes.trim(),
      })
      toast({ title: 'Hearing updated' })
      onClose()
      onSaved()
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Could not update the hearing'
      toast({ title: 'Could not update hearing', description: message, variant: 'destructive' })
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto scroll-slim sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-xl text-ink">Edit hearing</DialogTitle>
          <DialogDescription>{hearing.title}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="edit-hearing-status">Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger id="edit-hearing-status" aria-label="Hearing status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {HEARING_STATUSES.map((value) => (
                    <SelectItem key={value} value={value}>
                      {HEARING_STATUS_LABELS[value]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-hearing-date">Date and time</Label>
              <Input
                id="edit-hearing-date"
                type="datetime-local"
                value={hearingDate}
                onChange={(event) => setHearingDate(event.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-hearing-outcome">Outcome</Label>
            <Input
              id="edit-hearing-outcome"
              value={outcome}
              onChange={(event) => setOutcome(event.target.value)}
              placeholder="e.g. Adjourned to next month"
              maxLength={1000}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-hearing-notes">Notes</Label>
            <Textarea
              id="edit-hearing-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={3}
              maxLength={2000}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="rounded-full"
              onClick={onClose}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="submit" className="rounded-full" disabled={pending}>
              {pending ? 'Saving...' : 'Save hearing'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// Converts an ISO string to the value expected by datetime-local inputs.
function toLocalInputValue(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`
}
