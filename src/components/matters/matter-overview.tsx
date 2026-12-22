'use client'

// Overview tab: matter facts, client and lawyer cards, edit, close and archive.

import { useState } from 'react'
import {
  Archive,
  Gavel,
  Lock,
  Pencil,
  User as UserIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { StatusBadge } from '@/components/kala/status-badge'
import { StatCard } from '@/components/kala/stat-card'
import { apiPatch, apiPost, ApiError, formatDate } from '@/lib/api-client'
import { useToast } from '@/hooks/use-toast'
import { MATTER_STATUS, PRIORITY } from '@/lib/constants'
import type { MatterDetailView, MatterCounts, PracticeAreaOption } from './types'
import {
  canEditFull,
  canEditIntakeFields,
  canEditAnything,
  canCloseMatter,
  canArchiveMatter,
  isMatterArchived,
} from './matter-permissions'

const NONE_SENTINEL = '__none__'

const PRIORITY_LABELS: Record<string, string> = {
  LOW: 'Low',
  NORMAL: 'Normal',
  HIGH: 'High',
  URGENT: 'Urgent',
}

const STATUS_LABELS: Record<string, string> = {
  INTAKE: 'Intake',
  ACTIVE: 'Active',
  PENDING: 'Pending',
  ON_HOLD: 'On hold',
  HEARING_SCHEDULED: 'Hearing scheduled',
  CLOSED: 'Closed',
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-tertiary">{label}</p>
      <div className="mt-1 text-sm text-ink">{children}</div>
    </div>
  )
}

export function MatterOverview({
  actor,
  matter,
  counts,
  practiceAreaOptions,
  onChanged,
}: {
  actor: { id: string; name: string; role: string }
  matter: MatterDetailView
  counts: MatterCounts
  practiceAreaOptions: PracticeAreaOption[]
  onChanged: () => void
}) {
  const { toast } = useToast()
  const [editOpen, setEditOpen] = useState(false)
  const [closeOpen, setCloseOpen] = useState(false)
  const [pending, setPending] = useState(false)

  const editFull = canEditFull(matter, actor.id)
  const editIntake = canEditIntakeFields(matter, actor.id)
  const canEdit = canEditAnything(matter, actor.id)
  const canClose = canCloseMatter(matter, actor.id)
  const canArchive = canArchiveMatter(matter, actor.id)
  const archived = isMatterArchived(matter)

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Timeline events" value={counts.events} />
        <StatCard label="Hearings" value={counts.hearings} />
        <StatCard
          label="Open deadlines"
          value={counts.openDeadlines}
          accent={counts.openDeadlines > 0}
        />
        <StatCard label="Open tasks" value={counts.openTasks} />
      </div>

      <section className="kc-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg text-ink">Case file</h2>
          {canEdit ? (
            <Button variant="outline" size="sm" className="rounded-full" onClick={() => setEditOpen(true)}>
              <Pencil className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Edit details
            </Button>
          ) : null}
        </div>

        <div className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Reference">
            <span className="tnum">{matter.reference}</span>
          </Field>
          <Field label="Status">
            <StatusBadge status={matter.status} />
          </Field>
          <Field label="Priority">{PRIORITY_LABELS[matter.priority] ?? matter.priority}</Field>
          <Field label="Practice area">{matter.practiceAreaName ?? 'Not set'}</Field>
          <Field label="Jurisdiction">{matter.jurisdiction ?? 'Not set'}</Field>
          <Field label="Opposing party">{matter.opposingParty ?? 'Not recorded'}</Field>
          <Field label="Court">{matter.courtName ?? 'Not recorded'}</Field>
          <Field label="Court case number">{matter.courtCaseNumber ?? 'Not recorded'}</Field>
          <Field label="Opened">
            <span className="tnum">{formatDate(matter.openedAt)}</span>
          </Field>
          {matter.closedAt ? (
            <Field label="Closed">
              <span className="tnum">{formatDate(matter.closedAt)}</span>
            </Field>
          ) : null}
        </div>

        {matter.description ? (
          <div className="mt-6 border-t border-hairline pt-5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-tertiary">
              Description
            </p>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
              {matter.description}
            </p>
          </div>
        ) : null}

        {!canEdit && !archived ? (
          <p className="mt-6 border-t border-hairline pt-4 text-xs text-ink-tertiary">
            Editing is limited to the lead lawyer. Clients can adjust the basics while the matter
            is in intake, before a lawyer is assigned.
          </p>
        ) : null}
        {archived ? (
          <p className="mt-6 border-t border-hairline pt-4 text-xs text-ink-tertiary">
            This matter is archived and read-only.
          </p>
        ) : null}

        {canClose || canArchive ? (
          <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-hairline pt-5">
            {canClose ? (
              <Dialog open={closeOpen} onOpenChange={setCloseOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="rounded-full" disabled={pending}>
                    <Lock className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    Close matter
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <CloseMatterForm
                    matterId={matter.id}
                    pending={pending}
                    setPending={setPending}
                    onDone={() => {
                      setCloseOpen(false)
                      onChanged()
                    }}
                  />
                </DialogContent>
              </Dialog>
            ) : null}
            {canArchive ? (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" className="rounded-full" disabled={pending}>
                    <Archive className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    Archive
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle className="font-display text-ink">
                      Archive this matter?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      Archived matters are read-only and leave the working list. The record is
                      kept for your history.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      className="rounded-full"
                      onClick={async (event) => {
                        event.preventDefault()
                        setPending(true)
                        try {
                          await apiPost(`/api/matters/${matter.id}/archive`)
                          toast({ title: 'Matter archived' })
                          onChanged()
                        } catch (error) {
                          const message =
                            error instanceof ApiError ? error.message : 'Could not archive matter'
                          toast({
                            title: 'Could not archive matter',
                            description: message,
                            variant: 'destructive',
                          })
                        } finally {
                          setPending(false)
                        }
                      }}
                    >
                      Archive
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            ) : null}
          </div>
        ) : null}
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-hairline">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 font-display text-base text-ink">
              <UserIcon className="h-4 w-4 text-gold" aria-hidden="true" />
              Client
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm font-medium text-ink">{matter.clientName ?? 'Unknown'}</p>
            <p className="mt-0.5 text-xs text-ink-tertiary">Matter owner</p>
          </CardContent>
        </Card>
        <Card className="border-hairline">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 font-display text-base text-ink">
              <Gavel className="h-4 w-4 text-gold" aria-hidden="true" />
              Lawyer on record
            </CardTitle>
          </CardHeader>
          <CardContent>
            {matter.lawyerName ? (
              <>
                <p className="text-sm font-medium text-ink">{matter.lawyerName}</p>
                <p className="mt-0.5 text-xs text-ink-tertiary">Lead counsel</p>
              </>
            ) : (
              <p className="text-sm text-ink-secondary">
                No lawyer assigned yet. A lawyer joins through a consultation or engagement.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {canEdit ? (
        <EditMatterDialog
          open={editOpen}
          onOpenChange={setEditOpen}
          matter={matter}
          editFull={editFull}
          practiceAreaOptions={practiceAreaOptions}
          onChanged={onChanged}
        />
      ) : null}
    </div>
  )
}

function CloseMatterForm({
  matterId,
  pending,
  setPending,
  onDone,
}: {
  matterId: string
  pending: boolean
  setPending: (value: boolean) => void
  onDone: () => void
}) {
  const { toast } = useToast()
  const [note, setNote] = useState('')

  return (
    <>
      <DialogHeader>
        <DialogTitle className="font-display text-ink">Close this matter?</DialogTitle>
        <DialogDescription>
          Closing sets the status to closed and records it on the timeline. Add a short note for
          the record.
        </DialogDescription>
      </DialogHeader>
      <Textarea
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder="Optional closing note"
        rows={3}
        maxLength={1000}
      />
      <DialogFooter>
        <Button variant="outline" className="rounded-full" onClick={() => onDone()} disabled={pending}>
          Cancel
        </Button>
        <Button
          className="rounded-full"
          disabled={pending}
          onClick={async () => {
            setPending(true)
            try {
              await apiPost(`/api/matters/${matterId}/close`, { note: note.trim() || undefined })
              toast({ title: 'Matter closed' })
              onDone()
            } catch (error) {
              const message = error instanceof ApiError ? error.message : 'Could not close matter'
              toast({
                title: 'Could not close matter',
                description: message,
                variant: 'destructive',
              })
            } finally {
              setPending(false)
            }
          }}
        >
          {pending ? 'Closing...' : 'Close matter'}
        </Button>
      </DialogFooter>
    </>
  )
}

function EditMatterDialog({
  open,
  onOpenChange,
  matter,
  editFull,
  practiceAreaOptions,
  onChanged,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  matter: MatterDetailView
  editFull: boolean
  practiceAreaOptions: PracticeAreaOption[]
  onChanged: () => void
}) {
  const { toast } = useToast()
  const [pending, setPending] = useState(false)

  const [title, setTitle] = useState(matter.title)
  const [description, setDescription] = useState(matter.description ?? '')
  const [opposingParty, setOpposingParty] = useState(matter.opposingParty ?? '')
  const [status, setStatus] = useState(matter.status)
  const [priority, setPriority] = useState(matter.priority)
  const [jurisdiction, setJurisdiction] = useState(matter.jurisdiction ?? '')
  const [courtName, setCourtName] = useState(matter.courtName ?? '')
  const [courtCaseNumber, setCourtCaseNumber] = useState(matter.courtCaseNumber ?? '')
  const [practiceAreaKey, setPracticeAreaKey] = useState(matter.practiceAreaKey ?? NONE_SENTINEL)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    try {
      const payload: Record<string, unknown> = {
        title: title.trim(),
        description: description.trim(),
        opposingParty: opposingParty.trim(),
      }
      if (editFull) {
        payload.status = status
        payload.priority = priority
        payload.jurisdiction = jurisdiction.trim()
        payload.courtName = courtName.trim()
        payload.courtCaseNumber = courtCaseNumber.trim()
        payload.practiceAreaKey = practiceAreaKey === NONE_SENTINEL ? null : practiceAreaKey
      }

      await apiPatch(`/api/matters/${matter.id}`, payload)
      toast({ title: 'Matter updated' })
      onOpenChange(false)
      onChanged()
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Could not update matter'
      toast({
        title: 'Could not update matter',
        description: message,
        variant: 'destructive',
      })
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
      <DialogContent className="max-h-[90vh] overflow-y-auto scroll-slim sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-display text-xl text-ink">Edit matter</DialogTitle>
          <DialogDescription>
            {editFull
              ? 'As lead counsel you can steer the status, priority, court details and practice area.'
              : 'While the matter is in intake you can adjust the title, description and opposing party.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="edit-title">Title</Label>
            <Input
              id="edit-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
              minLength={3}
              maxLength={160}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-description">Description</Label>
            <Textarea
              id="edit-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={4}
              maxLength={4000}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-opposing-party">Opposing party</Label>
            <Input
              id="edit-opposing-party"
              value={opposingParty}
              onChange={(event) => setOpposingParty(event.target.value)}
              maxLength={160}
            />
          </div>

          {editFull ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-status">Status</Label>
                  <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger id="edit-status" aria-label="Status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.values(MATTER_STATUS)
                        .filter((value) => value !== 'ARCHIVED')
                        .map((value) => (
                          <SelectItem key={value} value={value}>
                            {STATUS_LABELS[value] ?? value}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  <p className="text-[11px] text-ink-tertiary">
                    Use the archive action on a closed matter instead.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-priority">Priority</Label>
                  <Select value={priority} onValueChange={setPriority}>
                    <SelectTrigger id="edit-priority" aria-label="Priority">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.values(PRIORITY).map((value) => (
                        <SelectItem key={value} value={value}>
                          {PRIORITY_LABELS[value]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-jurisdiction">Jurisdiction</Label>
                  <Input
                    id="edit-jurisdiction"
                    value={jurisdiction}
                    onChange={(event) => setJurisdiction(event.target.value)}
                    maxLength={120}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-practice-area">Practice area</Label>
                  <Select value={practiceAreaKey} onValueChange={setPracticeAreaKey}>
                    <SelectTrigger id="edit-practice-area" aria-label="Practice area">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="max-h-64 scroll-slim">
                      <SelectItem value={NONE_SENTINEL}>Not set</SelectItem>
                      {practiceAreaOptions.map((area) => (
                        <SelectItem key={area.key} value={area.key}>
                          {area.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-court">Court</Label>
                  <Input
                    id="edit-court"
                    value={courtName}
                    onChange={(event) => setCourtName(event.target.value)}
                    maxLength={160}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-court-case-number">Court case number</Label>
                  <Input
                    id="edit-court-case-number"
                    value={courtCaseNumber}
                    onChange={(event) => setCourtCaseNumber(event.target.value)}
                    maxLength={80}
                  />
                </div>
              </div>
            </>
          ) : null}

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
              {pending ? 'Saving...' : 'Save changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
