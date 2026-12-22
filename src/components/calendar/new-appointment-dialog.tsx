'use client'

// Dialog to request a new appointment with a contact I share a legal
// relationship with. Matter linking happens from the matter room, so new
// appointments start without a matter attached.

import * as React from 'react'
import { apiGet, apiPost } from '@/lib/api-client'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { EmptyState } from '@/components/kala/empty-state'
import { CalendarPlus, Handshake, Loader2 } from 'lucide-react'
import { roleLabel, type Contact } from '../messaging/types'

const TYPE_OPTIONS = [
  { value: 'CONSULTATION', label: 'Consultation' },
  { value: 'MEETING', label: 'Meeting' },
  { value: 'HEARING_PREP', label: 'Hearing prep' },
  { value: 'OTHER', label: 'Other' },
]

const MODE_OPTIONS = [
  { value: 'VIDEO', label: 'Video call' },
  { value: 'PHONE', label: 'Phone call' },
  { value: 'IN_PERSON', label: 'In person' },
]

export function NewAppointmentDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: () => void
}) {
  const { toast } = useToast()
  const [contacts, setContacts] = React.useState<Contact[] | null>(null)
  const [contactsError, setContactsError] = React.useState<string | null>(null)
  const [title, setTitle] = React.useState('')
  const [type, setType] = React.useState<string>('MEETING')
  const [date, setDate] = React.useState('')
  const [startTime, setStartTime] = React.useState('')
  const [endTime, setEndTime] = React.useState('')
  const [mode, setMode] = React.useState<string>('VIDEO')
  const [withUserId, setWithUserId] = React.useState<string | null>(null)
  const [notes, setNotes] = React.useState('')
  const [submitting, setSubmitting] = React.useState(false)

  React.useEffect(() => {
    if (!open) return
    let cancelled = false
    setContacts(null)
    setContactsError(null)
    setTitle('')
    setType('MEETING')
    setDate('')
    setStartTime('')
    setEndTime('')
    setMode('VIDEO')
    setWithUserId(null)
    setNotes('')
    apiGet<{ contacts: Contact[] }>('/api/calendar/contacts')
      .then((data) => {
        if (cancelled) return
        setContacts(data.contacts)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setContactsError(
          error instanceof Error ? error.message : 'Could not load your contacts.'
        )
      })
    return () => {
      cancelled = true
    }
  }, [open])

  async function submit() {
    if (!withUserId) {
      toast({
        variant: 'destructive',
        title: 'Pick a counterparty',
        description: 'Choose who this appointment is with before requesting it.',
      })
      return
    }
    if (!date || !startTime) {
      toast({
        variant: 'destructive',
        title: 'Pick a date and time',
        description: 'The appointment needs a start date and start time.',
      })
      return
    }
    const startAt = new Date(`${date}T${startTime}`)
    if (Number.isNaN(startAt.getTime())) {
      toast({
        variant: 'destructive',
        title: 'Invalid start time',
        description: 'Check the date and time you picked.',
      })
      return
    }
    if (startAt.getTime() <= Date.now()) {
      toast({
        variant: 'destructive',
        title: 'Appointment time must be in the future',
        description: 'Pick a start time that has not passed yet.',
      })
      return
    }
    let endAt: string | undefined
    if (endTime) {
      const end = new Date(`${date}T${endTime}`)
      if (Number.isNaN(end.getTime())) {
        toast({
          variant: 'destructive',
          title: 'Invalid end time',
          description: 'Check the end time you picked.',
        })
        return
      }
      if (end.getTime() <= startAt.getTime()) {
        toast({
          variant: 'destructive',
          title: 'End time must be after the start time',
        })
        return
      }
      endAt = end.toISOString()
    }

    setSubmitting(true)
    try {
      await apiPost('/api/appointments', {
        title: title.trim() || 'Appointment',
        type,
        startAt: startAt.toISOString(),
        endAt: endAt ?? undefined,
        mode,
        withUserId,
        notes: notes.trim() ? notes.trim() : undefined,
      })
      toast({
        title: 'Appointment requested',
        description: 'The counterparty has been asked to confirm it. You will see it on your calendar once confirmed.',
      })
      onCreated()
      onOpenChange(false)
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Could not request appointment',
        description:
          error instanceof Error
            ? error.message
            : 'Something went wrong. Please try again.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-ink">New appointment</DialogTitle>
          <DialogDescription>
            Request a consultation, meeting or hearing prep session. The request
            starts as pending until the counterparty confirms.
          </DialogDescription>
        </DialogHeader>

        {contacts === null && contactsError === null ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-ink-secondary">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading contacts
          </div>
        ) : contactsError !== null ? (
          <div className="rounded-xl border border-crimson/25 bg-crimson-tint p-4 text-sm text-crimson">
            {contactsError}
          </div>
        ) : contacts !== null && contacts.length === 0 ? (
          <EmptyState
            icon={Handshake}
            className="border-0 bg-canvas py-8"
            title="No contacts yet"
            description="You can only schedule with clients or lawyers you already work with. Start with a consultation or engagement."
          />
        ) : contacts !== null ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="appointment-title">Title</Label>
              <Input
                id="appointment-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Case review call"
                maxLength={200}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="appointment-type">Type</Label>
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger id="appointment-type" aria-label="Appointment type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TYPE_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="appointment-mode">Mode</Label>
                <Select value={mode} onValueChange={setMode}>
                  <SelectTrigger id="appointment-mode" aria-label="Appointment mode">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MODE_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-1.5 sm:col-span-1">
                <Label htmlFor="appointment-date">Date</Label>
                <Input
                  id="appointment-date"
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="appointment-start">Starts</Label>
                <Input
                  id="appointment-start"
                  type="time"
                  value={startTime}
                  onChange={(event) => setStartTime(event.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="appointment-end">Ends, optional</Label>
                <Input
                  id="appointment-end"
                  type="time"
                  value={endTime}
                  onChange={(event) => setEndTime(event.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="appointment-with">With</Label>
              <Select
                value={withUserId ?? undefined}
                onValueChange={(value) => setWithUserId(value)}
              >
                <SelectTrigger id="appointment-with" aria-label="Counterparty">
                  <SelectValue placeholder="Pick a client or lawyer" />
                </SelectTrigger>
                <SelectContent>
                  {contacts.map((contact) => (
                    <SelectItem key={contact.id} value={contact.id}>
                      {contact.name} ({roleLabel(contact.role)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="appointment-notes">Notes, optional</Label>
              <textarea
                id="appointment-notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                rows={2}
                maxLength={2000}
                placeholder="Agenda, links or anything the counterparty should prepare."
                className="scroll-slim rounded-md border border-hairline bg-elevated px-3 py-2 text-sm text-ink placeholder:text-ink-tertiary focus:border-hairline-strong focus:outline-none focus:ring-2 focus:ring-gold/25"
              />
            </div>

            <p className="rounded-lg bg-surface px-3 py-2 text-xs text-ink-secondary">
              Matter linking happens from the matter room, so new appointments
              start without a matter attached.
            </p>
          </div>
        ) : null}

        <DialogFooter>
          <Button
            type="button"
            onClick={submit}
            disabled={submitting || contacts === null || contacts.length === 0}
            className="rounded-full"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CalendarPlus className="h-4 w-4" />
            )}
            Request appointment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
