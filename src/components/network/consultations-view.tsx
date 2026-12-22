'use client'

import * as React from 'react'
import { Loader2, RefreshCw, Inbox } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { StatusBadge } from '@/components/kala/status-badge'
import { StatCard } from '@/components/kala/stat-card'
import { EmptyState } from '@/components/kala/empty-state'
import { useToast } from '@/hooks/use-toast'
import { apiGet, apiPatch, formatDate, formatDateTime, formatMoney, ApiError } from '@/lib/api-client'

export interface ConsultationRow {
  id: string
  topic: string
  description: string | null
  preferredDate: string
  mode: string
  status: string
  fee: number
  currency: string
  responseNotes: string | null
  createdAt: string
  counterpartyName: string
}

const MODE_LABELS: Record<string, string> = {
  VIDEO: 'Video call',
  PHONE: 'Phone call',
  IN_PERSON: 'In person',
}

function modeLabel(mode: string): string {
  return MODE_LABELS[mode] ?? mode
}

// Shared view for the consultations dashboard. role drives which actions
// are available: clients cancel, lawyers accept, decline and complete.
export function ConsultationsView({ role }: { role: 'CLIENT' | 'LAWYER' }) {
  const { toast } = useToast()
  const [items, setItems] = React.useState<ConsultationRow[]>([])
  const [loading, setLoading] = React.useState(true)
  const [refreshing, setRefreshing] = React.useState(false)
  const [statusFilter, setStatusFilter] = React.useState('')
  const [busyId, setBusyId] = React.useState<string | null>(null)
  const [declineTarget, setDeclineTarget] = React.useState<ConsultationRow | null>(null)
  const [declineNotes, setDeclineNotes] = React.useState('')
  const [declining, setDeclining] = React.useState(false)
  const [acceptTarget, setAcceptTarget] = React.useState<ConsultationRow | null>(null)
  const [acceptNotes, setAcceptNotes] = React.useState('')
  const [accepting, setAccepting] = React.useState(false)

  const load = React.useCallback(async (showRefreshing = false) => {
    if (showRefreshing) setRefreshing(true)
    try {
      const query = statusFilter ? `?status=${statusFilter}` : ''
      const data = await apiGet<{ items: ConsultationRow[] }>(`/api/consultations${query}`)
      setItems(data.items)
    } catch (err) {
      toast({
        title: 'Could not load consultations',
        description: err instanceof ApiError ? err.message : 'Please try again.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
      if (showRefreshing) setRefreshing(false)
    }
  }, [statusFilter, toast])

  React.useEffect(() => {
    setLoading(true)
    load()
  }, [load])

  async function patchStatus(id: string, status: string, responseNotes?: string) {
    setBusyId(id)
    try {
      await apiPatch(`/api/consultations/${id}`, {
        status,
        ...(responseNotes !== undefined ? { responseNotes } : {}),
      })
      toast({
        title: 'Consultation updated',
        description: `The request is now ${status.toLowerCase().replaceAll('_', ' ')}.`,
      })
      await load(true)
    } catch (err) {
      toast({
        title: 'Update failed',
        description: err instanceof ApiError ? err.message : 'Please try again.',
        variant: 'destructive',
      })
    } finally {
      setBusyId(null)
    }
  }

  async function submitAccept() {
    if (!acceptTarget) return
    setAccepting(true)
    await patchStatus(acceptTarget.id, 'ACCEPTED', acceptNotes.trim() || undefined)
    setAccepting(false)
    setAcceptTarget(null)
    setAcceptNotes('')
  }

  async function submitDecline() {
    if (!declineTarget) return
    setDeclining(true)
    await patchStatus(declineTarget.id, 'DECLINED', declineNotes.trim() || undefined)
    setDeclining(false)
    setDeclineTarget(null)
    setDeclineNotes('')
  }

  const counts = React.useMemo(
    () => ({
      requested: items.filter((item) => item.status === 'REQUESTED').length,
      accepted: items.filter((item) => item.status === 'ACCEPTED').length,
      completed: items.filter((item) => item.status === 'COMPLETED').length,
    }),
    [items]
  )

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm text-ink-tertiary">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        Loading consultations
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {role === 'LAWYER' ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Requested" value={counts.requested} hint="Awaiting your response" />
          <StatCard label="Accepted" value={counts.accepted} hint="Confirmed and upcoming" accent={counts.accepted > 0} />
          <StatCard label="Completed" value={counts.completed} hint="Held consultations" />
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {['', 'REQUESTED', 'ACCEPTED', 'COMPLETED', 'DECLINED', 'CANCELLED'].map((value) => (
            <button
              key={value || 'all'}
              type="button"
              onClick={() => setStatusFilter(value)}
              className={`rounded-full border px-3 py-1 text-xs font-medium kc-transition ${
                statusFilter === value
                  ? 'border-gold bg-gold-tint text-gold-hover'
                  : 'border-hairline text-ink-secondary hover:border-hairline-strong'
              }`}
            >
              {value === '' ? 'All' : value.replaceAll('_', ' ').toLowerCase()}
            </button>
          ))}
        </div>
        <Button
          variant="outline"
          size="sm"
          className="rounded-full"
          onClick={() => load(true)}
          disabled={refreshing}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
          Refresh
        </Button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={role === 'LAWYER' ? 'No consultation requests yet' : 'No consultations yet'}
          description={
            role === 'LAWYER'
              ? 'When clients request your time from your public profile, the requests appear here for you to accept or decline.'
              : 'Browse the verified directory and request a consultation. Your requests and their responses will appear here.'
          }
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li key={item.id} className="kc-card p-4 md:p-5">
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-display text-[17px] text-ink">{item.topic}</h3>
                    <StatusBadge status={item.status} />
                  </div>
                  <p className="mt-1 text-sm text-ink-secondary">
                    {role === 'LAWYER' ? 'Client' : 'Lawyer'}:{' '}
                    <span className="font-medium text-ink">{item.counterpartyName}</span>
                  </p>
                  <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-tertiary">
                    <span>
                      Preferred: <span className="tnum text-ink-secondary">{formatDateTime(item.preferredDate)}</span>
                    </span>
                    <span>Mode: <span className="text-ink-secondary">{modeLabel(item.mode)}</span></span>
                    <span>
                      Fee:{' '}
                      <span className="tnum text-ink-secondary">
                        {item.fee > 0 ? formatMoney(item.fee, item.currency) : 'Free'}
                      </span>
                    </span>
                    <span>
                      Requested on: <span className="tnum text-ink-secondary">{formatDate(item.createdAt)}</span>
                    </span>
                  </div>
                  {item.description ? (
                    <p className="mt-2 max-w-[70ch] text-sm text-ink-secondary">{item.description}</p>
                  ) : null}
                  {item.responseNotes ? (
                    <div className="kc-panel mt-3 px-3.5 py-2.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-tertiary">
                        {role === 'LAWYER' ? 'Your response notes' : 'Response from the lawyer'}
                      </p>
                      <p className="mt-1 text-sm text-ink-secondary">{item.responseNotes}</p>
                    </div>
                  ) : null}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {role === 'LAWYER' && item.status === 'REQUESTED' ? (
                    <>
                      <Button
                        size="sm"
                        className="rounded-full"
                        onClick={() => {
                          setAcceptTarget(item)
                          setAcceptNotes('')
                        }}
                        disabled={busyId === item.id}
                      >
                        Accept
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full border-crimson/30 text-crimson hover:bg-crimson-tint hover:text-crimson"
                        onClick={() => {
                          setDeclineTarget(item)
                          setDeclineNotes('')
                        }}
                        disabled={busyId === item.id}
                      >
                        Decline
                      </Button>
                    </>
                  ) : null}
                  {role === 'LAWYER' && item.status === 'ACCEPTED' ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-full"
                      onClick={() => patchStatus(item.id, 'COMPLETED')}
                      disabled={busyId === item.id}
                    >
                      {busyId === item.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : null}
                      Mark completed
                    </Button>
                  ) : null}
                  {role === 'CLIENT' && (item.status === 'REQUESTED' || item.status === 'ACCEPTED') ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-full border-crimson/30 text-crimson hover:bg-crimson-tint hover:text-crimson"
                      onClick={() => patchStatus(item.id, 'CANCELLED')}
                      disabled={busyId === item.id}
                    >
                      {busyId === item.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : null}
                      Cancel request
                    </Button>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Accept dialog with optional response notes */}
      <Dialog open={acceptTarget !== null} onOpenChange={(open) => !open && setAcceptTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl text-ink">Accept consultation</DialogTitle>
            <DialogDescription>
              Confirm the session for {acceptTarget?.counterpartyName}. Optional notes are shared with the client.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="accept-notes">Response notes, optional</Label>
            <Textarea
              id="accept-notes"
              value={acceptNotes}
              onChange={(event) => setAcceptNotes(event.target.value)}
              placeholder="e.g. I will send the video call link 10 minutes before."
              rows={3}
              maxLength={2000}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAcceptTarget(null)}>
              Back
            </Button>
            <Button onClick={submitAccept} disabled={accepting}>
              {accepting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              Accept request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Decline dialog with optional response notes */}
      <Dialog open={declineTarget !== null} onOpenChange={(open) => !open && setDeclineTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl text-ink">Decline consultation</DialogTitle>
            <DialogDescription>
              Let {declineTarget?.counterpartyName} know why you are declining. Optional but recommended.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="decline-notes">Response notes, optional</Label>
            <Textarea
              id="decline-notes"
              value={declineNotes}
              onChange={(event) => setDeclineNotes(event.target.value)}
              placeholder="e.g. I am in trials that week, please try again after the 20th."
              rows={3}
              maxLength={2000}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeclineTarget(null)}>
              Back
            </Button>
            <Button
              variant="destructive"
              onClick={submitDecline}
              disabled={declining}
            >
              {declining ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              Decline request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
