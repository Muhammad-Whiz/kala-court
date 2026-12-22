'use client'

import * as React from 'react'
import {
  Download,
  Eye,
  FileDown,
  Fingerprint,
  Link2,
  Loader2,
  Lock,
  LockOpen,
  StickyNote,
  Upload,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import { StatusBadge } from '@/components/kala/status-badge'
import { useToast } from '@/hooks/use-toast'
import { apiGet, apiPost, formatDateTime, formatBytes, ApiError } from '@/lib/api-client'
import { cn } from '@/lib/utils'
import { HashBlock } from './copy-value'
import { ShareLinksPanel } from './share-links-panel'
import {
  EVIDENCE_TYPE_LABELS,
  EVIDENCE_TYPE_ICONS,
  HASH_DISCLAIMER,
  type EvidenceEventItem,
  type EvidenceItem,
} from './vault-shared'

// Evidence detail: metadata, the full SHA-256 fingerprint, the vertical
// chain-of-custody timeline, notes, lock controls, the JSON report and share
// links. Opening the dialog records a VIEWED event server-side, which is why
// the timeline grows by itself.

const EVENT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  UPLOADED: Upload,
  VIEWED: Eye,
  SHARED: Link2,
  EXPORTED: FileDown,
  HASH_VERIFIED: Fingerprint,
  LOCKED: Lock,
  NOTE: StickyNote,
}

export function EvidenceDetailDialog({
  evidenceId,
  userId,
  open,
  onOpenChange,
  onEvidenceChanged,
}: {
  evidenceId: string | null
  userId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onEvidenceChanged: (item: EvidenceItem) => void
}) {
  const { toast } = useToast()
  const [detail, setDetail] = React.useState<EvidenceItem | null>(null)
  const [events, setEvents] = React.useState<EvidenceEventItem[]>([])
  const [loading, setLoading] = React.useState(false)
  const [note, setNote] = React.useState('')
  const [savingNote, setSavingNote] = React.useState(false)
  const [togglingLock, setTogglingLock] = React.useState(false)

  const loadDetail = React.useCallback(async (id: string) => {
    setLoading(true)
    try {
      const data = await apiGet<{ evidence: EvidenceItem; events: EvidenceEventItem[] }>(
        `/api/evidence/${id}`
      )
      setDetail(data.evidence)
      setEvents(data.events)
      onEvidenceChanged(data.evidence)
    } catch (err) {
      toast({
        title: 'Could not load evidence',
        description: err instanceof ApiError ? err.message : 'Close the dialog and try again.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    if (!open || !evidenceId) return
    setDetail(null)
    setEvents([])
    setNote('')
    void loadDetail(evidenceId)
  }, [open, evidenceId, loadDetail])

  if (!evidenceId) return null

  async function addNote() {
    if (!note.trim() || !detail) return
    setSavingNote(true)
    try {
      await apiPost(`/api/evidence/${detail.id}/events`, {
        action: 'NOTE',
        details: note.trim(),
      })
      setNote('')
      toast({ title: 'Note added to the chain of custody' })
      await loadDetail(detail.id)
    } catch (err) {
      toast({
        title: 'Could not add the note',
        description: err instanceof ApiError ? err.message : 'Try again in a moment.',
        variant: 'destructive',
      })
    } finally {
      setSavingNote(false)
    }
  }

  async function toggleLock() {
    if (!detail) return
    setTogglingLock(true)
    try {
      const locking = detail.status !== 'LOCKED'
      await apiPost(`/api/evidence/${detail.id}/${locking ? 'lock' : 'unlock'}`)
      toast({
        title: locking ? 'Evidence locked' : 'Evidence unlocked',
        description: locking
          ? 'The record is marked LOCKED for preservation.'
          : 'The record is ACTIVE again.',
      })
      await loadDetail(detail.id)
    } catch (err) {
      toast({
        title: 'Could not change the lock',
        description: err instanceof ApiError ? err.message : 'Try again in a moment.',
        variant: 'destructive',
      })
    } finally {
      setTogglingLock(false)
    }
  }

  const Icon = detail ? EVIDENCE_TYPE_ICONS[detail.type] ?? StickyNote : StickyNote
  const isOwner = detail ? detail.ownerId === userId : false

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto scroll-slim">
        <DialogHeader>
          <div className="flex items-start gap-3 pr-6">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-tint">
              <Icon className="h-5 w-5 text-gold" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <DialogTitle className="break-words text-left">
                {detail ? detail.title : 'Evidence'}
              </DialogTitle>
              <DialogDescription className="mt-1 flex flex-wrap items-center gap-2">
                {detail ? (
                  <>
                    <span className="text-xs font-semibold uppercase tracking-wide text-ink-tertiary">
                      {EVIDENCE_TYPE_LABELS[detail.type] ?? detail.type}
                    </span>
                    <StatusBadge status={detail.status} />
                    <span className="tnum text-xs text-ink-tertiary">
                      {events.length} event{events.length === 1 ? '' : 's'}
                    </span>
                  </>
                ) : (
                  <span className="text-xs text-ink-tertiary">Loading...</span>
                )}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {loading && !detail ? (
          <p className="py-6 text-center text-sm text-ink-tertiary">Loading evidence...</p>
        ) : detail ? (
          <div className="space-y-5">
            {detail.description ? (
              <p className="text-sm leading-relaxed text-ink-secondary">{detail.description}</p>
            ) : null}

            <section aria-label="Evidence metadata" className="grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
              <MetaRow label="Matter">
                {detail.matter ? `${detail.matter.title} (${detail.matter.reference})` : 'Not linked'}
              </MetaRow>
              <MetaRow label="Underlying document">
                {detail.document ? detail.document.name : 'None'}
              </MetaRow>
              <MetaRow label="Source">{detail.source ?? 'Not recorded'}</MetaRow>
              <MetaRow label="Location">{detail.location ?? 'Not recorded'}</MetaRow>
              <MetaRow label="Collected on">
                <span className="tnum">{formatDateTime(detail.collectedAt)}</span>
              </MetaRow>
              <MetaRow label="Size">
                <span className="tnum">{formatBytes(detail.sizeBytes)}</span>
              </MetaRow>
              <MetaRow label="File type">
                <code className="font-mono text-xs">{detail.mimeType ?? 'unknown'}</code>
              </MetaRow>
              <MetaRow label="Added">
                <span className="tnum">{formatDateTime(detail.createdAt)}</span>
              </MetaRow>
            </section>

            <section aria-label="SHA-256 fingerprint" className="space-y-2">
              <p className="eyebrow">SHA-256 fingerprint</p>
              <HashBlock hash={detail.sha256} />
              <p className="flex items-start gap-2 rounded-xl border border-gold/30 bg-gold-tint p-3 text-[11px] leading-relaxed text-ink-secondary">
                <Fingerprint className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
                <span>{HASH_DISCLAIMER}</span>
              </p>
            </section>

            <Separator />

            <section aria-label="Chain of custody" className="space-y-3">
              <h3 className="font-display text-base text-ink">Chain of custody</h3>
              {events.length === 0 ? (
                <p className="text-xs text-ink-tertiary">No events recorded yet.</p>
              ) : (
                <ol className="relative space-y-0 pl-1">
                  {events.map((event, index) => {
                    const EventIcon = EVENT_ICONS[event.action] ?? StickyNote
                    const last = index === events.length - 1
                    return (
                      <li key={event.id} className="relative flex gap-3 pb-4 pl-1">
                        {!last ? (
                          <span
                            aria-hidden="true"
                            className="absolute left-[19px] top-9 h-[calc(100%-1.25rem)] w-px bg-hairline"
                          />
                        ) : null}
                        <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-hairline bg-elevated">
                          <EventIcon className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1 pt-1">
                          <p className="text-sm font-medium text-ink">
                            {EVENT_LABELS[event.action] ?? event.action.replaceAll('_', ' ').toLowerCase()}
                            <span className="tnum ml-2 text-[11px] font-normal text-ink-tertiary">
                              {formatDateTime(event.occurredAt)}
                            </span>
                          </p>
                          <p className="text-xs text-ink-secondary">
                            {event.actor?.name ?? 'System'}
                          </p>
                          {event.details ? (
                            <p className="mt-0.5 break-words text-xs text-ink-tertiary">{event.details}</p>
                          ) : null}
                        </div>
                      </li>
                    )
                  })}
                </ol>
              )}

              <div className="rounded-xl border border-hairline bg-surface p-3.5">
                <Label htmlFor="evidence-note" className="text-xs">
                  Add a note to the chain of custody
                </Label>
                <Textarea
                  id="evidence-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                  maxLength={1000}
                  placeholder="Handed over to Mr. Ahmed for court filing"
                  className="mt-1.5 bg-elevated"
                />
                <div className="mt-2 flex justify-end">
                  <Button
                    type="button"
                    size="sm"
                    className="rounded-full"
                    onClick={addNote}
                    disabled={!note.trim() || savingNote}
                  >
                    {savingNote ? 'Saving' : 'Add note'}
                  </Button>
                </div>
              </div>
            </section>

            <Separator />

            <section aria-label="Evidence actions" className="space-y-3">
              <h3 className="font-display text-base text-ink">Actions</h3>
              <div className="flex flex-wrap gap-2">
                {detail.documentId ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-full"
                    onClick={() => {
                      window.location.href = `/api/documents/${detail.documentId}/download`
                    }}
                  >
                    <Download className="mr-1.5 h-4 w-4" aria-hidden="true" />
                    Download file
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-full"
                  onClick={() => window.open(`/api/evidence/${detail.id}/report`, '_blank', 'noopener')}
                >
                  <FileDown className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Custody report (JSON)
                </Button>
                {isOwner ? (
                  <Button
                    type="button"
                    variant={detail.status === 'LOCKED' ? 'default' : 'outline'}
                    className={cn('rounded-full', detail.status === 'LOCKED' && 'bg-gold text-white hover:bg-gold-hover')}
                    onClick={toggleLock}
                    disabled={togglingLock}
                  >
                    {togglingLock ? (
                      <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : detail.status === 'LOCKED' ? (
                      <LockOpen className="mr-1.5 h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Lock className="mr-1.5 h-4 w-4" aria-hidden="true" />
                    )}
                    {detail.status === 'LOCKED' ? 'Unlock' : 'Lock'}
                  </Button>
                ) : null}
              </div>
              <p className="text-xs leading-relaxed text-ink-tertiary">
                Locking marks the record LOCKED in the chain of custody. It signals preservation
                intent to your team; it does not change or encrypt the file itself.
              </p>

              <div className="pt-1">
                <ShareLinksPanel evidenceId={detail.id} title={detail.title} />
              </div>
            </section>
          </div>
        ) : (
          <p className="py-6 text-center text-sm text-ink-tertiary">This evidence could not be loaded.</p>
        )}
      </DialogContent>
    </Dialog>
  )
}

const EVENT_LABELS: Record<string, string> = {
  UPLOADED: 'Uploaded',
  VIEWED: 'Viewed',
  SHARED: 'Shared',
  EXPORTED: 'Exported',
  HASH_VERIFIED: 'Hash verified',
  LOCKED: 'Locked',
  NOTE: 'Note',
}

function MetaRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-tertiary">{label}</p>
      <p className="mt-0.5 text-sm text-ink">{children}</p>
    </div>
  )
}
