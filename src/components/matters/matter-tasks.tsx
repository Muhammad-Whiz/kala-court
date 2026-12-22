'use client'

// Tasks tab for a matter: list work, change status, assign within the matter
// via /api/tasks and /api/tasks/[id].

import { useCallback, useEffect, useState } from 'react'
import { ListChecks, Plus, Trash2 } from 'lucide-react'
import Link from 'next/link'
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
import { EmptyState } from '@/components/kala/empty-state'
import { apiGet, apiPost, apiPatch, apiDelete, ApiError, formatDate } from '@/lib/api-client'
import { useToast } from '@/hooks/use-toast'
import { PRIORITY, TASK_STATUS } from '@/lib/constants'
import type { TaskView, MatterDetailView, UserOption } from './types'
import { canAssignOthersOn, isMatterArchived } from './matter-permissions'

const TASK_STATUS_LABELS: Record<string, string> = {
  TODO: 'To do',
  IN_PROGRESS: 'In progress',
  DONE: 'Done',
  CANCELLED: 'Cancelled',
}

const PRIORITY_LABELS: Record<string, string> = {
  LOW: 'Low',
  NORMAL: 'Normal',
  HIGH: 'High',
  URGENT: 'Urgent',
}

function isOverdue(task: TaskView): boolean {
  if (!task.dueDate || task.status === 'DONE' || task.status === 'CANCELLED') return false
  return new Date(task.dueDate).getTime() < Date.now()
}

export function MatterTasks({
  matterId,
  matter,
  actorId,
}: {
  matterId: string
  matter: MatterDetailView
  actorId: string
}) {
  const { toast } = useToast()
  const [tasks, setTasks] = useState<TaskView[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [addOpen, setAddOpen] = useState(false)

  const archived = isMatterArchived(matter)
  const canAssignOthers = canAssignOthersOn(matter, actorId) && !archived

  // Assignee options: the matter client, the lawyer and every participant.
  const assigneeOptions: UserOption[] = (() => {
    const options: UserOption[] = []
    if (matter.clientName) {
      options.push({
        id: matter.clientId,
        name: matter.clientName,
        email: '',
        role: 'CLIENT',
      })
    }
    if (matter.lawyerId && matter.lawyerName) {
      options.push({
        id: matter.lawyerId,
        name: matter.lawyerName,
        email: '',
        role: 'LAWYER',
      })
    }
    for (const participant of matter.participants) {
      if (!options.some((option) => option.id === participant.userId)) {
        options.push({
          id: participant.userId,
          name: participant.user.name,
          email: participant.user.email,
          role: participant.role,
        })
      }
    }
    return options.filter((option) => canAssignOthers || option.id === actorId)
  })()

  const load = useCallback(async () => {
    setLoadError(false)
    try {
      const result = await apiGet<{ items: TaskView[] }>(
        `/api/tasks?matterId=${encodeURIComponent(matterId)}`
      )
      setTasks(result.items)
    } catch (error) {
      setLoadError(true)
      const message = error instanceof ApiError ? error.message : 'Could not load tasks'
      toast({ title: 'Could not load tasks', description: message, variant: 'destructive' })
    }
  }, [matterId, toast])

  useEffect(() => {
    const timer = setTimeout(load, 0)
    return () => clearTimeout(timer)
  }, [load])

  async function setStatus(task: TaskView, status: string) {
    try {
      await apiPatch(`/api/tasks/${task.id}`, { status })
      toast({ title: `Task moved to ${TASK_STATUS_LABELS[status] ?? status.toLowerCase()}` })
      await load()
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Could not update the task'
      toast({ title: 'Could not update task', description: message, variant: 'destructive' })
    }
  }

  async function remove(task: TaskView) {
    try {
      await apiDelete(`/api/tasks/${task.id}`)
      toast({ title: 'Task deleted' })
      await load()
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Could not delete the task'
      toast({ title: 'Could not delete task', description: message, variant: 'destructive' })
    }
  }

  const openCount = tasks?.filter((task) => task.status === 'TODO' || task.status === 'IN_PROGRESS').length ?? 0

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-secondary">
          Work on this matter: {openCount} open {openCount === 1 ? 'task' : 'tasks'} across
          everyone involved.
        </p>
        {!archived ? (
          <Button size="sm" className="rounded-full" onClick={() => setAddOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Add task
          </Button>
        ) : null}
      </div>

      {tasks === null ? (
        <div className="space-y-3" aria-label="Loading tasks">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="kc-card p-5">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="mt-2 h-3 w-1/4" />
            </div>
          ))}
        </div>
      ) : loadError ? (
        <EmptyState
          icon={ListChecks}
          title="Tasks unavailable"
          description="The task list could not be loaded. Check your connection and try again."
          action={
            <Button variant="outline" className="rounded-full" onClick={load}>
              Try again
            </Button>
          }
        />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="No tasks on this matter yet"
          description={
            archived
              ? 'This archived matter has no tasks recorded.'
              : 'Break the case into steps: filings to prepare, documents to gather, calls to make.'
          }
          action={
            !archived ? (
              <Button className="rounded-full" onClick={() => setAddOpen(true)}>
                Add the first task
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="kc-card max-h-[34rem] divide-y divide-hairline overflow-y-auto scroll-slim">
          {tasks.map((task) => {
            const overdue = isOverdue(task)
            const canDelete = task.ownerId === actorId
            return (
              <li key={task.id} className="p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className={`text-sm font-medium ${overdue ? 'text-crimson' : 'text-ink'}`}>
                      {task.title}
                    </p>
                    <p className="tnum mt-1 text-xs">
                      <span className={overdue ? 'font-semibold text-crimson' : 'text-ink-tertiary'}>
                        {task.dueDate ? `Due ${formatDate(task.dueDate)}${overdue ? ' · Overdue' : ''}` : 'No due date'}
                      </span>
                      <span className="text-ink-tertiary">
                        {' '}
                        · {PRIORITY_LABELS[task.priority] ?? task.priority} priority · assigned to{' '}
                        {task.assigneeName ?? 'Unassigned'}
                      </span>
                    </p>
                    {task.completedAt ? (
                      <p className="tnum mt-0.5 text-xs text-verified">
                        Completed {formatDate(task.completedAt)}
                      </p>
                    ) : null}
                    {task.description ? (
                      <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-ink-secondary">
                        {task.description}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Select value={task.status} onValueChange={(value) => setStatus(task, value)}>
                      <SelectTrigger
                        className="h-8 w-32 rounded-full text-xs"
                        aria-label={`Status for ${task.title}`}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.values(TASK_STATUS).map((value) => (
                          <SelectItem key={value} value={value}>
                            {TASK_STATUS_LABELS[value]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {canDelete ? (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            className="rounded-full text-crimson hover:text-crimson"
                            aria-label={`Delete task ${task.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle className="font-display text-ink">
                              Delete this task?
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              {task.title} will be removed. This cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              className="rounded-full bg-crimson text-white hover:bg-crimson/90"
                              onClick={async (event) => {
                                event.preventDefault()
                                await remove(task)
                              }}
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    ) : null}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <p className="text-xs text-ink-tertiary">
        Need to plan across matters? Open the{' '}
        <Link href="/dashboard/tasks" className="font-medium text-gold hover:text-gold-hover">
          personal task board
        </Link>
        .
      </p>

      {!archived ? (
        <AddTaskDialog
          open={addOpen}
          onOpenChange={setAddOpen}
          matterId={matterId}
          assigneeOptions={assigneeOptions}
          canAssignOthers={canAssignOthers}
          onSaved={load}
        />
      ) : null}
    </section>
  )
}

function AddTaskDialog({
  open,
  onOpenChange,
  matterId,
  assigneeOptions,
  canAssignOthers,
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  matterId: string
  assigneeOptions: UserOption[]
  canAssignOthers: boolean
  onSaved: () => void
}) {
  const { toast } = useToast()
  const [pending, setPending] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [priority, setPriority] = useState<string>(PRIORITY.NORMAL)
  const [assigneeId, setAssigneeId] = useState('')

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    try {
      await apiPost('/api/tasks', {
        title: title.trim(),
        description: description.trim() || undefined,
        matterId,
        dueDate: dueDate || undefined,
        priority,
        assigneeId: assigneeId || undefined,
      })
      toast({ title: 'Task added' })
      setTitle('')
      setDescription('')
      setDueDate('')
      setPriority(PRIORITY.NORMAL)
      setAssigneeId('')
      onOpenChange(false)
      onSaved()
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Could not add the task'
      toast({ title: 'Could not add task', description: message, variant: 'destructive' })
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
          <DialogTitle className="font-display text-xl text-ink">Add task</DialogTitle>
          <DialogDescription>
            {canAssignOthers
              ? 'Assign work to anyone involved in this matter.'
              : 'Tasks you add here are assigned to you.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="task-title">Title</Label>
            <Input
              id="task-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Prepare written statement draft"
              required
              minLength={2}
              maxLength={160}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="task-due">Due date</Label>
              <Input
                id="task-due"
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="task-priority">Priority</Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger id="task-priority" aria-label="Task priority">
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
          {assigneeOptions.length > 1 ? (
            <div className="space-y-1.5">
              <Label htmlFor="task-assignee">Assign to</Label>
              <Select value={assigneeId} onValueChange={setAssigneeId}>
                <SelectTrigger id="task-assignee" aria-label="Task assignee">
                  <SelectValue placeholder="Yourself" />
                </SelectTrigger>
                <SelectContent className="max-h-64 scroll-slim">
                  {assigneeOptions.map((option) => (
                    <SelectItem key={option.id} value={option.id}>
                      {option.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[11px] text-ink-tertiary">
                Leave on yourself, or pick someone else on the matter.
              </p>
            </div>
          ) : null}
          <div className="space-y-1.5">
            <Label htmlFor="task-description">Details</Label>
            <Textarea
              id="task-description"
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
              {pending ? 'Adding...' : 'Add task'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
