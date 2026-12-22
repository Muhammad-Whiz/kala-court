'use client'

// Month calendar with a unified event feed (hearings, appointments, deadlines),
// a day panel with appointment actions, an upcoming list, and a dialog to
// request new appointments.

import * as React from 'react'
import Link from 'next/link'
import {
  addDays,
  addMonths,
  endOfDay,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { apiGet, apiPatch } from '@/lib/api-client'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusBadge } from '@/components/kala/status-badge'
import { NewAppointmentDialog } from './new-appointment-dialog'
import { cn } from '@/lib/utils'
import { AlertTriangle, CalendarClock, CalendarPlus, ChevronLeft, ChevronRight, Gavel } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

type CalendarEventKind = 'hearing' | 'appointment' | 'deadline'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const KIND_META: Record<
  CalendarEventKind,
  { label: string; dot: string; icon: LucideIcon; tint: string }
> = {
  hearing: {
    label: 'Hearing',
    dot: 'bg-gold',
    icon: Gavel,
    tint: 'bg-gold-tint text-gold',
  },
  appointment: {
    label: 'Appointment',
    dot: 'bg-verified',
    icon: CalendarClock,
    tint: 'bg-verified-tint text-verified',
  },
  deadline: {
    label: 'Deadline',
    dot: 'bg-crimson',
    icon: AlertTriangle,
    tint: 'bg-crimson-tint text-crimson',
  },
}

export interface CalendarEvent {
  kind: CalendarEventKind
  id: string
  title: string
  date: string
  matterId: string | null
  matterRef: string | null
  status: string
  time?: string
  counterpartyName?: string | null
  canConfirm?: boolean
}

function dayKey(date: Date): string {
  return format(date, 'yyyy-MM-dd')
}

function formatEventTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

export function CalendarClient() {
  const { toast } = useToast()
  // Date maths depend on the browser timezone, so render real content only
  // after mount to keep the server and client markup identical.
  const [mounted, setMounted] = React.useState(false)
  const [monthCursor, setMonthCursor] = React.useState<Date>(() =>
    startOfMonth(new Date())
  )
  const [selectedDate, setSelectedDate] = React.useState<Date>(() =>
    startOfDay(new Date())
  )
  const [events, setEvents] = React.useState<CalendarEvent[] | null>(null)
  const [upcoming, setUpcoming] = React.useState<CalendarEvent[] | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [actingId, setActingId] = React.useState<string | null>(null)
  const [refreshKey, setRefreshKey] = React.useState(0)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  // Six-week grid starting Monday.
  const gridStart = React.useMemo(
    () => startOfWeek(startOfMonth(monthCursor), { weekStartsOn: 1 }),
    [monthCursor]
  )
  const gridDays = React.useMemo(
    () => Array.from({ length: 42 }, (_, i) => addDays(gridStart, i)),
    [gridStart]
  )
  const rangeFrom = React.useMemo(() => startOfDay(gridStart), [gridStart])
  const rangeTo = React.useMemo(() => endOfDay(addDays(gridStart, 41)), [gridStart])

  React.useEffect(() => {
    let cancelled = false
    setError(null)
    async function load() {
      try {
        const data = await apiGet<{ events: CalendarEvent[] }>(
          `/api/calendar?from=${encodeURIComponent(rangeFrom.toISOString())}&to=${encodeURIComponent(rangeTo.toISOString())}`
        )
        if (cancelled) return
        setEvents(data.events)
      } catch (err) {
        if (cancelled) return
        setError(err instanceof Error ? err.message : 'Could not load the calendar.')
        setEvents([])
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [rangeFrom, rangeTo, refreshKey])

  // Next 5 events across all kinds, from now over the following 90 days.
  React.useEffect(() => {
    let cancelled = false
    async function load() {
      const from = new Date()
      const to = new Date(Date.now() + 90 * 86400000)
      try {
        const data = await apiGet<{ events: CalendarEvent[] }>(
          `/api/calendar?from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`
        )
        if (cancelled) return
        setUpcoming(data.events.slice(0, 5))
      } catch {
        if (cancelled) return
        setUpcoming([])
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [refreshKey])

  const eventsByDay = React.useMemo(() => {
    const map = new Map<string, CalendarEvent[]>()
    for (const event of events ?? []) {
      const key = dayKey(new Date(event.date))
      const list = map.get(key)
      if (list) list.push(event)
      else map.set(key, [event])
    }
    return map
  }, [events])

  const selectedKey = dayKey(selectedDate)
  const selectedEvents = eventsByDay.get(selectedKey) ?? []

  async function respondToAppointment(id: string, status: 'CONFIRMED' | 'CANCELLED') {
    setActingId(id)
    try {
      await apiPatch(`/api/appointments/${id}`, { status })
      toast({
        title: status === 'CONFIRMED' ? 'Appointment confirmed' : 'Appointment cancelled',
        description:
          status === 'CONFIRMED'
            ? 'The appointment is now locked in on both calendars.'
            : 'The appointment has been cancelled for both parties.',
      })
      setRefreshKey((key) => key + 1)
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Could not update appointment',
        description:
          err instanceof Error ? err.message : 'Something went wrong. Please try again.',
      })
    } finally {
      setActingId(null)
    }
  }

  function goToday() {
    const today = startOfDay(new Date())
    setMonthCursor(startOfMonth(today))
    setSelectedDate(today)
  }

  if (!mounted) {
    return (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]" aria-busy="true">
        <section className="kc-card p-4 md:p-5">
          <Skeleton className="h-7 w-40" />
          <div className="mt-5 grid grid-cols-7 gap-1.5">
            {Array.from({ length: 42 }).map((_, i) => (
              <Skeleton key={i} className="aspect-square rounded-xl md:aspect-auto md:h-20" />
            ))}
          </div>
        </section>
        <aside className="flex flex-col gap-6">
          <section className="kc-card p-4 md:p-5">
            <Skeleton className="h-6 w-32" />
            <div className="mt-4 space-y-3">
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
            </div>
          </section>
          <section className="kc-card p-4 md:p-5">
            <Skeleton className="h-6 w-28" />
            <div className="mt-4 space-y-3">
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-12 w-full rounded-xl" />
            </div>
          </section>
        </aside>
      </div>
    )
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      {/* Month grid */}
      <section className="kc-card p-4 md:p-5" aria-label="Month calendar">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl text-ink">
            {format(monthCursor, 'MMMM yyyy')}
          </h2>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              className="rounded-full"
              onClick={() => setMonthCursor((c) => addMonths(c, -1))}
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" className="rounded-full" onClick={goToday}>
              Today
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="rounded-full"
              onClick={() => setMonthCursor((c) => addMonths(c, 1))}
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button
              className="ml-1 rounded-full"
              size="sm"
              onClick={() => setDialogOpen(true)}
            >
              <CalendarPlus className="h-4 w-4" />
              New appointment
            </Button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1.5" aria-hidden="true">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="pb-1 text-center text-[11px] font-semibold uppercase tracking-wide text-ink-tertiary"
            >
              {day}
            </div>
          ))}
        </div>

        {events === null && !error ? (
          <div className="mt-1 grid grid-cols-7 gap-1.5">
            {Array.from({ length: 42 }).map((_, i) => (
              <Skeleton key={i} className="aspect-square rounded-xl md:aspect-auto md:h-20" />
            ))}
          </div>
        ) : error ? (
          <div className="mt-4 rounded-xl border border-crimson/25 bg-crimson-tint p-4 text-sm text-crimson">
            {error}
          </div>
        ) : (
          <>
            <div
              className="mt-1 grid grid-cols-7 gap-1.5"
              role="grid"
              aria-label={format(monthCursor, 'MMMM yyyy')}
            >
              {gridDays.map((day) => {
                const dayEvents = eventsByDay.get(dayKey(day)) ?? []
                const kinds = [...new Set(dayEvents.map((e) => e.kind))]
                const selected = isSameDay(day, selectedDate)
                const inMonth = isSameMonth(day, monthCursor)
                return (
                  <button
                    key={day.toISOString()}
                    type="button"
                    role="gridcell"
                    onClick={() => setSelectedDate(startOfDay(day))}
                    aria-label={`${format(day, 'd MMMM yyyy')}, ${dayEvents.length} ${dayEvents.length === 1 ? 'event' : 'events'}`}
                    aria-selected={selected}
                    className={cn(
                      'relative flex aspect-square flex-col items-center justify-center rounded-xl border border-transparent p-1 kc-transition md:aspect-auto md:h-20 md:items-start md:justify-start md:p-2',
                      inMonth ? 'bg-elevated hover:bg-canvas' : 'bg-canvas text-ink-tertiary',
                      isToday(day) && 'ring-2 ring-gold',
                      selected && 'border-hairline-strong bg-gold-tint/50'
                    )}
                  >
                    <span
                      className={cn(
                        'tnum text-sm leading-none',
                        isToday(day) && 'font-bold text-gold-hover',
                        !inMonth && 'opacity-50'
                      )}
                    >
                      {format(day, 'd')}
                    </span>
                    <span className="mt-1.5 flex items-center gap-1">
                      {kinds.slice(0, 3).map((kind) => (
                        <span
                          key={kind}
                          className={cn('h-1.5 w-1.5 rounded-full', KIND_META[kind].dot)}
                          aria-hidden="true"
                        />
                      ))}
                    </span>
                    {dayEvents.length > 3 ? (
                      <span className="tnum absolute bottom-1 right-1.5 text-[10px] font-semibold text-ink-tertiary md:bottom-1.5">
                        +{dayEvents.length - 3}
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-hairline pt-3">
              {(Object.keys(KIND_META) as CalendarEventKind[]).map((kind) => (
                <span key={kind} className="flex items-center gap-1.5 text-xs text-ink-secondary">
                  <span className={cn('h-2 w-2 rounded-full', KIND_META[kind].dot)} aria-hidden="true" />
                  {KIND_META[kind].label}
                </span>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Side panel */}
      <aside className="flex flex-col gap-6">
        <section className="kc-card p-4 md:p-5" aria-label="Events on the selected day">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-lg text-ink">
              {format(selectedDate, 'EEEE, d MMM')}
            </h3>
            <span className="tnum text-xs text-ink-tertiary">
              {selectedEvents.length === 0
                ? 'No events'
                : `${selectedEvents.length} ${selectedEvents.length === 1 ? 'event' : 'events'}`}
            </span>
          </div>

          {events === null && !error ? (
            <div className="mt-4 space-y-3">
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
            </div>
          ) : selectedEvents.length === 0 ? (
            <p className="mt-4 rounded-xl bg-surface px-3 py-4 text-sm text-ink-secondary">
              Nothing on this day. Hearings, appointments and deadlines appear
              here as they are added to your matters.
            </p>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {selectedEvents.map((event) => (
                <EventCard
                  key={`${event.kind}-${event.id}`}
                  event={event}
                  acting={actingId === event.id}
                  onRespond={respondToAppointment}
                />
              ))}
            </ul>
          )}
        </section>

        <section className="kc-card p-4 md:p-5" aria-label="Upcoming events">
          <h3 className="font-display text-lg text-ink">Upcoming</h3>
          {upcoming === null ? (
            <div className="mt-4 space-y-3">
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-12 w-full rounded-xl" />
            </div>
          ) : upcoming.length === 0 ? (
            <p className="mt-4 rounded-xl bg-surface px-3 py-4 text-sm text-ink-secondary">
              Nothing scheduled in the next 90 days.
            </p>
          ) : (
            <ul className="mt-3 flex flex-col">
              {upcoming.map((event) => {
                const meta = KIND_META[event.kind]
                const Icon = meta.icon
                return (
                  <li key={`${event.kind}-${event.id}`}>
                    <button
                      type="button"
                      onClick={() => {
                        const date = startOfDay(new Date(event.date))
                        setSelectedDate(date)
                        if (!isSameMonth(date, monthCursor)) {
                          setMonthCursor(startOfMonth(date))
                        }
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left kc-transition hover:bg-canvas/70"
                    >
                      <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', meta.tint)}>
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-ink">
                          {event.title}
                        </span>
                        <span className="tnum block text-xs text-ink-tertiary">
                          {meta.label} · {format(new Date(event.date), 'd MMM')} at {formatEventTime(event.date)}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </aside>

      <NewAppointmentDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onCreated={() => setRefreshKey((key) => key + 1)}
      />
    </div>
  )
}

function EventCard({
  event,
  acting,
  onRespond,
}: {
  event: CalendarEvent
  acting: boolean
  onRespond: (id: string, status: 'CONFIRMED' | 'CANCELLED') => Promise<void>
}) {
  const meta = KIND_META[event.kind]
  const Icon = meta.icon
  const isAppointment = event.kind === 'appointment'
  const canConfirm = isAppointment && event.status === 'REQUESTED' && event.canConfirm === true
  const canCancel =
    isAppointment && (event.status === 'REQUESTED' || event.status === 'CONFIRMED')

  return (
    <li className="rounded-xl border border-hairline bg-elevated p-3">
      <div className="flex items-start gap-3">
        <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', meta.tint)}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink">{event.title}</p>
          <p className="tnum mt-0.5 text-xs text-ink-tertiary">
            {meta.label} · {formatEventTime(event.date)}
            {isAppointment && event.counterpartyName
              ? ` · with ${event.counterpartyName}`
              : null}
          </p>
          {event.matterId && event.matterRef ? (
            <Link
              href={`/dashboard/matters/${event.matterId}`}
              className="tnum mt-1 inline-block text-xs font-medium text-gold kc-transition hover:text-gold-hover"
            >
              {event.matterRef}
            </Link>
          ) : (
            <p className="mt-1 text-xs text-ink-tertiary">Not linked to a matter</p>
          )}
        </div>
        <StatusBadge status={event.status} />
      </div>

      {isAppointment && (canConfirm || canCancel) ? (
        <div className="mt-3 flex items-center gap-2 border-t border-hairline pt-3">
          {canConfirm ? (
            <Button
              size="sm"
              className="rounded-full"
              disabled={acting}
              onClick={() => onRespond(event.id, 'CONFIRMED')}
            >
              Confirm
            </Button>
          ) : null}
          {canCancel ? (
            <Button
              size="sm"
              variant="outline"
              className="rounded-full border-crimson/30 text-crimson hover:bg-crimson-tint hover:text-crimson"
              disabled={acting}
              onClick={() => onRespond(event.id, 'CANCELLED')}
            >
              Cancel
            </Button>
          ) : null}
          {acting ? (
            <span className="text-xs text-ink-tertiary">Updating...</span>
          ) : null}
        </div>
      ) : null}

      {isAppointment && event.status === 'REQUESTED' && event.canConfirm === false ? (
        <p className="mt-2 text-xs text-ink-tertiary">
          Waiting for the counterparty to confirm.
        </p>
      ) : null}
    </li>
  )
}
