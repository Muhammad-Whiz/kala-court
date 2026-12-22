'use client'

// Deadlines tab: track due dates via /api/matters/[id]/deadlines and
// /api/deadlines/[id]. Overdue open deadlines are highlighted crimson.

import { useCallback, useEffect, useState } from 'react'
import { CalendarClock, Plus, Trash2 } from 'lucide-react'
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { StatusBadge } from '@/components/kala/status-badge'
import { EmptyState } from '@/components/kala/empty-state'
import { apiGet, apiPost, apiPatch, apiDelete, ApiError, formatDate } from '@/lib/api-client'
import { useToast } from '@/hooks/use-toast'
import type { DeadlineView, MatterDetailView } from './types'
import { canManageCase, isMatterArchived } from './matter-permissions'

// Deadline categories mirror the values stored by the API.
const DEADLINE_CATEGORIES = ['LIMITATION', 'FILING', 'COURT_ORDERED', 'INTERNAL'] as const

const CATEGORY_LABELS: Record<string, string> = {
  LIMITATION: 'Limitation',
  FILING: 'Filing',
  COURT_ORDERED: 'Court ordered',
  INTERNAL: 'Internal',
}

const DEADLINE_STATUS_LABELS: Record<string, string> = {
  OPEN: 'Reopen',
  DONE: 'Mark done',
  MISSED: 'Mark missed',
}

function isOverdue(deadline: DeadlineView): boolean {
  if (deadline.status !== 'OPEN') return false
  return new Date(deadline.dueDate).getTime() < Date.now()
}

export function MatterDeadlines({
  matterId,
  matter,
  actorId,
}: {
  matterId: string
  matter: MatterDetailView
  actorId: string
}) {
  const { toast } = useToast()
  const [deadlines, setDeadlines] = useState<DeadlineView[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [addOpen, setAddOpen] = useState(false)

  const canManage = canManageCase(matter, actorId) && !isMatterArchived(matter)

  const load = useCallback(async () => {
    setLoadError(false)
    try {
      const result = await apiGet<{ items: DeadlineView[] }>(
        `/api/matters/${matterId}/deadlines`
      )
      setDeadlines(result.items)
    } catch (error) {
      setLoadError(true)
      const message = error instanceof ApiError ? error.message : 'Could not load deadlines'
      toast({ title: 'Could not load deadlines', description: message, variant: 'destructive' })
    }
  }, [matterId, toast])

  useEffect(() => {
    const timer = setTimeout(load, 0)
    return () => clearTimeout(timer)
  }, [load])

  async function setStatus(deadline: DeadlineView, status: string) {
    try {
      await apiPatch(`/api/deadlines/${deadline.id}`, { status })
      toast({
        title:
          status === 'DONE'
            ? 'Deadline marked as done'
            : status === 'MISSED'
              ? 'Deadline marked as missed'
              : 'Deadline reopened',
      })
      await load()
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Could not update the deadline'
      toast({ title: 'Could not update deadline', description: message, variant: 'destructive' })
    }
  }

  async function remove(deadline: DeadlineView) {
    try {
      await apiDelete(`/api/deadlines/${deadline.id}`)
      toast({ title: 'Deadline deleted' })
      await load()
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Could not delete the deadline'
      toast({ title: 'Could not delete deadline', description: message, variant: 'destructive' })
    }
  }

  const overdueCount = deadlines?.filter(isOverdue).length ?? 0

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-secondary">
          {overdueCount > 0
            ? `${overdueCount} ${overdueCount === 1 ? 'deadline is' : 'deadlines are'} past due and still open.`
            : 'Statutory, court-ordered and internal dates, with reminders before each.'}
        </p>
        {canManage ? (
          <Button size="sm" className="rounded-full" onClick={() => setAddOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Add deadline
          </Button>
        ) : null}
      </div>

      {deadlines === null ? (
        <div className="space-y-3" aria-label="Loading deadlines">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="kc-card p-5">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="mt-2 h-3 w-1/3" />
            </div>
          ))}
        </div>
      ) : loadError ? (
        <EmptyState
          icon={CalendarClock}
          title="Deadlines unavailable"
          description="The deadline list could not be loaded. Check your connection and try again."
          action={
            <Button variant="outline" className="rounded-full" onClick={load}>
              Try again
            </Button>
          }
        />
      ) : deadlines.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No deadlines tracked yet"
          description={
            canManage
              ? 'Add limitation dates, filing cutoffs and court-ordered steps so nothing slips.'
              : 'No deadlines have been added yet. Your lawyer tracks court dates here.'
          }
          action={
            canManage ? (
              <Button className="rounded-full" onClick={() => setAddOpen(true)}>
                Add the first deadline
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="kc-card max-h-[34rem] divide-y divide-hairline overflow-y-auto scroll-slim">
          {deadlines.map((deadline) => {
            const overdue = isOverdue(deadline)
            return (
              <li key={deadline.id} className="p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <p className={`text-sm font-medium ${overdue ? 'text-crimson' : 'text-ink'}`}>
                        {deadline.title}
                      </p>
                      <StatusBadge status={deadline.status} />
                      <span className="rounded-full border border-hairline bg-surface px-2 py-0.5 text-[11px] text-ink-secondary">
                        {CATEGORY_LABELS[deadline.category] ?? deadline.category}
                      </span>
                    </div>
                    <p className="tnum mt-1 text-xs">
                      <span className={overdue ? 'font-semibold text-crimson' : 'text-ink-tertiary'}>
                        Due {formatDate(deadline.dueDate)}
                        {overdue ? ' · Overdue' : ''}
                      </span>
                      <span className="text-ink-tertiary">
                        {' '}
                        · reminder {deadline.reminderDays}{' '}
                        {deadline.reminderDays === 1 ? 'day' : 'days'} before
                      </span>
                    </p>
                    {deadline.completedAt ? (
                      <p className="tnum mt-0.5 text-xs text-verified">
                        Completed {formatDate(deadline.completedAt)}
                      </p>
                    ) : null}
                    {deadline.description ? (
                      <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-ink-secondary">
                        {deadline.description}
                      </p>
                    ) : null}
                  </div>

                  {canManage ? (
                    <div className="flex shrink-0 items-center gap-2">
                      {deadline.status === 'OPEN' ? (
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-full"
                          onClick={() => setStatus(deadline, 'DONE')}
                        >
                          Mark done
                        </Button>
                      ) : null}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            className="rounded-full"
                            aria-label={`More actions for ${deadline.title}`}
                          >
                            Manage
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuLabel className="text-xs">Status</DropdownMenuLabel>
                          {['OPEN', 'DONE', 'MISSED'].map((value) => (
                            <DropdownMenuItem
                              key={value}
                              disabled={deadline.status === value}
                              onClick={() => setStatus(deadline, value)}
                            >
                              {DEADLINE_STATUS_LABELS[value] ?? value}
                            </DropdownMenuItem>
                          ))}
                          <DropdownMenuSeparator />
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <DropdownMenuItem
                                className="text-crimson focus:text-crimson"
                                onSelect={(event) => event.preventDefault()}
                              >
                                <Trash2 className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
                                Delete deadline
                              </DropdownMenuItem>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle className="font-display text-ink">
                                  Delete this deadline?
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  {deadline.title}, due {formatDate(deadline.dueDate)}, will be
                                  removed. This cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel className="rounded-full">
                                  Keep it
                                </AlertDialogCancel>
                                <AlertDialogAction
                                  className="rounded-full bg-crimson text-white hover:bg-crimson/90"
                                  onClick={async (event) => {
                                    event.preventDefault()
                                    await remove(deadline)
                                  }}
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {canManage ? (
        <AddDeadlineDialog
          open={addOpen}
          onOpenChange={setAddOpen}
          matterId={matterId}
          onSaved={load}
        />
      ) : null}
    </section>
  )
}

function AddDeadlineDialog({
  open,
  onOpenChange,
  matterId,
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  matterId: string
  onSaved: () => void
}) {
  const { toast } = useToast()
  const [pending, setPending] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [category, setCategory] = useState('INTERNAL')
  const [reminderDays, setReminderDays] = useState('3')

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    try {
      await apiPost(`/api/matters/${matterId}/deadlines`, {
        title: title.trim(),
        description: description.trim() || undefined,
        dueDate,
        category,
        reminderDays: Number.parseInt(reminderDays, 10) || 0,
      })
      toast({ title: 'Deadline added' })
      setTitle('')
      setDescription('')
      setDueDate('')
      setCategory('INTERNAL')
      setReminderDays('3')
      onOpenChange(false)
      onSaved()
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Could not add the deadline'
      toast({ title: 'Could not add deadline', description: message, variant: 'destructive' })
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
          <DialogTitle className="font-display text-xl text-ink">Add deadline</DialogTitle>
          <DialogDescription>
            Limitation dates are the strictest: record them carefully.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="deadline-title">Title</Label>
            <Input
              id="deadline-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Written statement due"
              required
              maxLength={160}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="deadline-due">Due date</Label>
              <Input
                id="deadline-due"
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="deadline-category">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger id="deadline-category" aria-label="Deadline category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(DEADLINE_CATEGORIES).map((value) => (
                    <SelectItem key={value} value={value}>
                      {CATEGORY_LABELS[value]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="deadline-reminder">Reminder days before</Label>
            <Input
              id="deadline-reminder"
              type="number"
              min={0}
              max={90}
              value={reminderDays}
              onChange={(event) => setReminderDays(event.target.value)}
              className="w-32"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="deadline-description">Notes</Label>
            <Textarea
              id="deadline-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
              maxLength={2000}
              placeholder="Optional details"
            />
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
              {pending ? 'Adding...' : 'Add deadline'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
