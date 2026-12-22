'use client'

// Timeline tab: case events with an add-note form. Data comes from
// /api/matters/[id]/events.

import { useCallback, useEffect, useState } from 'react'
import {
  CalendarDays,
  FileText,
  Gavel,
  Info,
  MessageSquarePlus,
  Receipt,
  RefreshCw,
  Scale,
  StickyNote,
  FileUp,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { EmptyState } from '@/components/kala/empty-state'
import { apiGet, apiPost, ApiError, formatDateTime } from '@/lib/api-client'
import { useToast } from '@/hooks/use-toast'
import type { CaseEventView } from './types'

const EVENT_TYPES = ['NOTE', 'FILING', 'HEARING', 'DECISION', 'DOCUMENT', 'PAYMENT', 'OTHER']

const EVENT_TYPE_LABELS: Record<string, string> = {
  NOTE: 'Note',
  FILING: 'Filing',
  HEARING: 'Hearing',
  DECISION: 'Decision',
  STATUS_CHANGE: 'Status change',
  DOCUMENT: 'Document',
  PAYMENT: 'Payment',
  OTHER: 'Other',
}

const EVENT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  NOTE: StickyNote,
  FILING: FileUp,
  HEARING: Gavel,
  DECISION: Scale,
  STATUS_CHANGE: RefreshCw,
  DOCUMENT: FileText,
  PAYMENT: Receipt,
  OTHER: Info,
}

export function MatterTimeline({
  matterId,
  canWrite,
}: {
  matterId: string
  canWrite: boolean
}) {
  const { toast } = useToast()
  const [events, setEvents] = useState<CaseEventView[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [pending, setPending] = useState(false)

  const [type, setType] = useState('NOTE')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [eventDate, setEventDate] = useState('')

  const load = useCallback(async () => {
    setLoadError(false)
    try {
      const result = await apiGet<{ items: CaseEventView[] }>(
        `/api/matters/${matterId}/events`
      )
      setEvents(result.items)
    } catch (error) {
      setLoadError(true)
      const message = error instanceof ApiError ? error.message : 'Could not load the timeline'
      toast({ title: 'Could not load timeline', description: message, variant: 'destructive' })
    }
  }, [matterId, toast])

  useEffect(() => {
    load()
  }, [load])

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    try {
      await apiPost(`/api/matters/${matterId}/events`, {
        type,
        title: title.trim(),
        description: description.trim() || undefined,
        eventDate: eventDate || undefined,
      })
      toast({ title: 'Event added to the timeline' })
      setTitle('')
      setDescription('')
      setEventDate('')
      setType('NOTE')
      setFormOpen(false)
      await load()
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Could not add the event'
      toast({ title: 'Could not add event', description: message, variant: 'destructive' })
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-secondary">
          A running record of what happened: notes, filings, decisions and status changes.
        </p>
        {canWrite ? (
          <Button
            variant={formOpen ? 'outline' : 'default'}
            size="sm"
            className="rounded-full"
            onClick={() => setFormOpen((open) => !open)}
            aria-expanded={formOpen}
          >
            {formOpen ? 'Hide form' : 'Add note'}
          </Button>
        ) : null}
      </div>

      {formOpen && canWrite ? (
        <form onSubmit={submit} className="kc-card space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="event-type">Type</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger id="event-type" aria-label="Event type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EVENT_TYPES.map((value) => (
                    <SelectItem key={value} value={value}>
                      {EVENT_TYPE_LABELS[value]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="event-title">Title</Label>
              <Input
                id="event-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Short summary of what happened"
                required
                maxLength={160}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="event-description">Details</Label>
            <Textarea
              id="event-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Optional details"
              rows={3}
              maxLength={2000}
            />
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1.5">
              <Label htmlFor="event-date">Date</Label>
              <Input
                id="event-date"
                type="date"
                value={eventDate}
                onChange={(event) => setEventDate(event.target.value)}
                className="w-full sm:w-48"
              />
              <p className="text-[11px] text-ink-tertiary">Leave empty for today.</p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-full"
                onClick={() => setFormOpen(false)}
                disabled={pending}
              >
                Cancel
              </Button>
              <Button type="submit" className="rounded-full" disabled={pending || !title.trim()}>
                {pending ? 'Adding...' : 'Add to timeline'}
              </Button>
            </div>
          </div>
        </form>
      ) : null}

      {events === null ? (
        <div className="space-y-3" aria-label="Loading timeline">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="kc-card flex gap-4 p-5">
              <Skeleton className="h-9 w-9 rounded-full" />
              <div className="w-full space-y-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : loadError ? (
        <EmptyState
          icon={CalendarDays}
          title="Timeline unavailable"
          description="The timeline could not be loaded. Check your connection and try again."
          action={
            <Button variant="outline" className="rounded-full" onClick={load}>
              Try again
            </Button>
          }
        />
      ) : events.length === 0 ? (
        <EmptyState
          icon={StickyNote}
          title="No events yet"
          description="Notes, filings and decisions will appear here as they happen. Start by adding the first note."
          action={
            canWrite ? (
              <Button className="rounded-full" onClick={() => setFormOpen(true)}>
                Add the first note
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ol className="kc-card divide-y divide-hairline">
          {events.map((event) => {
            const Icon = EVENT_ICONS[event.type] ?? Info
            return (
              <li key={event.id} className="flex gap-4 p-4 sm:p-5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold-tint">
                  <Icon className="h-4 w-4 text-gold" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <p className="text-sm font-medium text-ink">{event.title}</p>
                    <p className="tnum text-xs text-ink-tertiary">
                      {formatDateTime(event.eventDate)}
                    </p>
                  </div>
                  <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink-tertiary">
                    {EVENT_TYPE_LABELS[event.type] ?? event.type}
                    {event.createdByName ? ` · ${event.createdByName}` : ''}
                  </p>
                  {event.description ? (
                    <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
                      {event.description}
                    </p>
                  ) : null}
                </div>
              </li>
            )
          })}
          <li className="px-4 py-3 text-xs text-ink-tertiary sm:px-5">
            Showing the latest {events.length} {events.length === 1 ? 'event' : 'events'}.
          </li>
        </ol>
      )}
    </section>
  )
}
