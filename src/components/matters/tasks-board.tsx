'use client'

// Personal task board for /dashboard/tasks. Three status columns on desktop,
// stacked lists on mobile, with quick add and inline status changes.

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { CheckCircle2, ListChecks, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
import { PageHeader } from '@/components/kala/page-header'
import { EmptyState } from '@/components/kala/empty-state'
import { apiGet, apiPost, apiPatch, apiDelete, ApiError, formatDate } from '@/lib/api-client'
import { useToast } from '@/hooks/use-toast'
import { PRIORITY, TASK_STATUS } from '@/lib/constants'
import type { TaskListResponse, TaskView } from './types'

const TASK_STATUS_LABELS: Record<string, string> = {
  TODO: 'To do',
  IN_PROGRESS: 'In progress',
  DONE: 'Done',
  CANCELLED: 'Cancelled',
}

const COLUMNS: { status: string; title: string; hint: string }[] = [
  { status: TASK_STATUS.TODO, title: 'To do', hint: 'Queued work, nothing started yet' },
  { status: TASK_STATUS.IN_PROGRESS, title: 'In progress', hint: 'Actively being worked on' },
  { status: TASK_STATUS.DONE, title: 'Done', hint: 'Completed and stamped' },
]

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

export function TasksBoard({ actorId }: { actorId: string }) {
  const { toast } = useToast()
  const [tasks, setTasks] = useState<TaskView[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [pending, setPending] = useState(false)

  const [quickTitle, setQuickTitle] = useState('')
  const [quickDue, setQuickDue] = useState('')
  const [quickPriority, setQuickPriority] = useState<string>(PRIORITY.NORMAL)

  const load = useCallback(async () => {
    setLoadError(false)
    try {
      const result = await apiGet<TaskListResponse>('/api/tasks')
      setTasks(result.items)
    } catch (error) {
      setLoadError(true)
      const message = error instanceof ApiError ? error.message : 'Could not load tasks'
      toast({ title: 'Could not load tasks', description: message, variant: 'destructive' })
    }
  }, [toast])

  useEffect(() => {
    load()
  }, [load])

  const grouped = useMemo(() => {
    const map = new Map<string, TaskView[]>()
    for (const status of Object.values(TASK_STATUS)) map.set(status, [])
    for (const task of tasks ?? []) map.get(task.status)?.push(task)
    return map
  }, [tasks])

  const overdueCount = (tasks ?? []).filter(isOverdue).length

  async function quickAdd(event: React.FormEvent) {
    event.preventDefault()
    if (pending || !quickTitle.trim()) return
    setPending(true)
    try {
      await apiPost('/api/tasks', {
        title: quickTitle.trim(),
        dueDate: quickDue || undefined,
        priority: quickPriority,
      })
      toast({ title: 'Task added to your board' })
      setQuickTitle('')
      setQuickDue('')
      setQuickPriority(PRIORITY.NORMAL)
      await load()
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Could not add the task'
      toast({ title: 'Could not add task', description: message, variant: 'destructive' })
    } finally {
      setPending(false)
    }
  }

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

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Your work"
        title="Tasks"
        description="Everything assigned to you or created by you, across all matters. Overdue items are marked in crimson."
      />

      {overdueCount > 0 ? (
        <p className="flex items-center gap-2 rounded-xl border border-crimson/30 bg-crimson-tint px-4 py-3 text-sm text-crimson">
          <ListChecks className="h-4 w-4 shrink-0" aria-hidden="true" />
          {overdueCount} {overdueCount === 1 ? 'task is' : 'tasks are'} past their due date.
        </p>
      ) : null}

      <form onSubmit={quickAdd} className="kc-card p-4 sm:p-5">
        <p className="font-display text-base text-ink">Quick add</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end">
          <div className="space-y-1.5">
            <Label htmlFor="quick-title">Task</Label>
            <Input
              id="quick-title"
              value={quickTitle}
              onChange={(event) => setQuickTitle(event.target.value)}
              placeholder="What needs doing?"
              maxLength={160}
              required
              minLength={2}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="quick-due">Due</Label>
            <Input
              id="quick-due"
              type="date"
              value={quickDue}
              onChange={(event) => setQuickDue(event.target.value)}
              className="sm:w-40"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="quick-priority">Priority</Label>
            <Select value={quickPriority} onValueChange={setQuickPriority}>
              <SelectTrigger id="quick-priority" aria-label="Task priority" className="sm:w-32">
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
          <Button type="submit" className="rounded-full" disabled={pending || !quickTitle.trim()}>
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Add
          </Button>
        </div>
        <p className="mt-2 text-xs text-ink-tertiary">
          Personal tasks stay on your board. Tasks tied to a matter live in that matter too.
        </p>
      </form>

      {tasks === null && !loadError ? (
        <div className="grid gap-4 md:grid-cols-3" aria-label="Loading tasks">
          {COLUMNS.map((column) => (
            <div key={column.status} className="kc-card space-y-3 p-5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ))}
        </div>
      ) : loadError ? (
        <EmptyState
          icon={ListChecks}
          title="Tasks unavailable"
          description="Your task board could not be loaded. Check your connection and try again."
          action={
            <Button variant="outline" className="rounded-full" onClick={load}>
              Try again
            </Button>
          }
        />
      ) : (tasks ?? []).length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="No tasks yet"
          description="Add your first task above. Tasks assigned to you from a matter appear here automatically."
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            {COLUMNS.map((column) => {
              const columnTasks = grouped.get(column.status) ?? []
              return (
                <section key={column.status} className="kc-card flex flex-col p-4 sm:p-5">
                  <div className="flex items-baseline justify-between">
                    <h2 className="font-display text-base text-ink">{column.title}</h2>
                    <span className="tnum text-xs text-ink-tertiary">{columnTasks.length}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-ink-tertiary">{column.hint}</p>
                  <ul className="mt-4 max-h-96 space-y-3 overflow-y-auto scroll-slim pr-1">
                    {columnTasks.length === 0 ? (
                      <li className="rounded-lg border border-dashed border-hairline-strong bg-elevated px-3 py-4 text-center text-xs text-ink-tertiary">
                        Nothing here right now.
                      </li>
                    ) : (
                      columnTasks.map((task) => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          actorId={actorId}
                          onStatus={(status) => setStatus(task, status)}
                          onDelete={() => remove(task)}
                        />
                      ))
                    )}
                  </ul>
                </section>
              )
            })}
          </div>

          {(grouped.get(TASK_STATUS.CANCELLED) ?? []).length > 0 ? (
            <section className="kc-card p-4 sm:p-5">
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-base text-ink-tertiary">Cancelled</h2>
                <span className="tnum text-xs text-ink-tertiary">
                  {(grouped.get(TASK_STATUS.CANCELLED) ?? []).length}
                </span>
              </div>
              <ul className="mt-3 space-y-2">
                {(grouped.get(TASK_STATUS.CANCELLED) ?? []).map((task) => (
                  <li
                    key={task.id}
                    className="flex items-center justify-between gap-3 rounded-lg bg-canvas px-3 py-2"
                  >
                    <p className="truncate text-sm text-ink-tertiary line-through">{task.title}</p>
                    <span className="tnum shrink-0 text-xs text-ink-tertiary">
                      {TASK_STATUS_LABELS[task.status]}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
    </div>
  )
}

function TaskCard({
  task,
  actorId,
  onStatus,
  onDelete,
}: {
  task: TaskView
  actorId: string
  onStatus: (status: string) => void
  onDelete: () => void
}) {
  const overdue = isOverdue(task)
  const urgent = task.priority === 'URGENT' || task.priority === 'HIGH'

  return (
    <li
      className={`rounded-xl border bg-elevated p-3 kc-transition ${
        overdue ? 'border-crimson/40' : 'border-hairline'
      }`}
    >
      <p className={`text-sm font-medium leading-snug ${overdue ? 'text-crimson' : 'text-ink'}`}>
        {task.title}
      </p>
      <p className="tnum mt-1 text-xs">
        <span className={overdue ? 'font-semibold text-crimson' : 'text-ink-tertiary'}>
          {task.dueDate ? `Due ${formatDate(task.dueDate)}${overdue ? ' · Overdue' : ''}` : 'No due date'}
        </span>
      </p>
      <p className="mt-1 text-xs text-ink-tertiary">
        {urgent ? (
          <span className="font-semibold text-gold-hover">
            {PRIORITY_LABELS[task.priority]} priority ·{' '}
          </span>
        ) : null}
        {task.matterReference ? (
          <>
            <Link
              href={`/dashboard/matters/${task.matterId}`}
              className="tnum font-medium text-gold hover:text-gold-hover"
            >
              {task.matterReference}
            </Link>
            {' · '}
          </>
        ) : (
          <>Personal · </>
        )}
        {task.assigneeName ? `Assigned: ${task.assigneeName}` : 'Unassigned'}
      </p>
      <div className="mt-3 flex items-center justify-between gap-2">
        <Select value={task.status} onValueChange={onStatus}>
          <SelectTrigger
            className="h-8 w-36 rounded-full text-xs"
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
        {task.ownerId === actorId ? (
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
                <AlertDialogTitle className="font-display text-ink">Delete this task?</AlertDialogTitle>
                <AlertDialogDescription>
                  {task.title} will be removed from your board. This cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
                <AlertDialogAction
                  className="rounded-full bg-crimson text-white hover:bg-crimson/90"
                  onClick={async (event) => {
                    event.preventDefault()
                    onDelete()
                  }}
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        ) : null}
      </div>
      {task.status === 'DONE' ? (
        <p className="tnum mt-2 flex items-center gap-1 text-[11px] text-verified">
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          Completed {formatDate(task.completedAt)}
        </p>
      ) : null}
    </li>
  )
}
