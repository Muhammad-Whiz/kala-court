'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { CalendarClock, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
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
import { useToast } from '@/hooks/use-toast'
import { apiPost, formatMoney, ApiError } from '@/lib/api-client'
import { CONSULTATION_MODES } from './practice-areas'

function localMinDateTime(): string {
  const now = new Date()
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset(), 0, 0)
  return now.toISOString().slice(0, 16)
}

export interface ConsultationDialogLawyer {
  id: string
  name: string
  fee: number
  currency: string
}

// Request-consultation dialog for authenticated clients. Posts to
// /api/consultations and surfaces honest server errors on failure.
export function ConsultationDialog({
  lawyer,
  label = 'Request consultation',
  variant = 'default',
  className,
  buttonClassName,
}: {
  lawyer: ConsultationDialogLawyer
  label?: string
  variant?: 'default' | 'outline' | 'gold-solid'
  className?: string
  buttonClassName?: string
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [open, setOpen] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [topic, setTopic] = React.useState('')
  const [description, setDescription] = React.useState('')
  const [preferredDate, setPreferredDate] = React.useState('')
  const [mode, setMode] = React.useState('VIDEO')

  function reset() {
    setTopic('')
    setDescription('')
    setPreferredDate('')
    setMode('VIDEO')
    setError(null)
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)

    if (topic.trim().length < 3) {
      setError('Please describe the topic in at least 3 characters.')
      return
    }
    if (!preferredDate) {
      setError('Please pick a preferred date and time.')
      return
    }
    const preferred = new Date(preferredDate)
    if (Number.isNaN(preferred.getTime()) || preferred.getTime() <= Date.now()) {
      setError('The preferred date must be in the future.')
      return
    }

    setSubmitting(true)
    try {
      await apiPost('/api/consultations', {
        lawyerId: lawyer.id,
        topic: topic.trim(),
        description: description.trim() || undefined,
        preferredDate: preferred.toISOString(),
        mode,
      })
      toast({
        title: 'Consultation requested',
        description: `Your request was sent to ${lawyer.name}. You will hear back once they respond.`,
      })
      setOpen(false)
      reset()
      router.refresh()
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Something went wrong. Please try again.'
      setError(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setError(null)
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant={variant === 'gold-solid' ? 'default' : variant}
          className={buttonClassName}
        >
          <CalendarClock className="h-4 w-4" aria-hidden="true" />
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-xl text-ink">
            Request a consultation
          </DialogTitle>
          <DialogDescription>
            Send a request to {lawyer.name}. They accept, decline or complete it from their
            consultations inbox. The fee below is their listed consultation fee.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          <div className="kc-panel flex items-center justify-between px-4 py-3">
            <span className="text-xs font-medium uppercase tracking-wide text-ink-tertiary">
              Consultation fee
            </span>
            <span className="tnum font-display text-lg text-ink">
              {lawyer.fee > 0 ? formatMoney(lawyer.fee, lawyer.currency) : 'Free'}
            </span>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="consult-topic">Topic</Label>
            <Input
              id="consult-topic"
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              placeholder="What do you need help with?"
              maxLength={160}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="consult-description">Details</Label>
            <Textarea
              id="consult-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Share context so the lawyer can prepare. Max 4000 characters."
              rows={4}
              maxLength={4000}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="consult-date">Preferred date and time</Label>
              <Input
                id="consult-date"
                type="datetime-local"
                min={localMinDateTime()}
                value={preferredDate}
                onChange={(event) => setPreferredDate(event.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="consult-mode">Mode</Label>
              <Select value={mode} onValueChange={setMode}>
                <SelectTrigger id="consult-mode" aria-label="Consultation mode">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CONSULTATION_MODES.map((option) => (
                    <SelectItem key={option.key} value={option.key}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {error ? (
            <p className="rounded-lg border border-crimson/25 bg-crimson-tint px-3 py-2 text-xs font-medium text-crimson" role="alert">
              {error}
            </p>
          ) : null}

          <DialogFooter className="items-center gap-3 sm:justify-between">
            <Link
              href="/dashboard/consultations"
              className="text-xs font-medium text-ink-secondary underline-offset-4 hover:text-gold hover:underline"
            >
              My consultations
            </Link>
            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Sending
                </>
              ) : (
                'Send request'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
