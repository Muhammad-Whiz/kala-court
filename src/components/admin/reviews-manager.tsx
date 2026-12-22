'use client'

import * as React from 'react'
import { apiGet, apiPatch, formatDate } from '@/lib/api-client'
import { useToast } from '@/hooks/use-toast'
import { StatusBadge } from '@/components/kala/status-badge'
import { EmptyState } from '@/components/kala/empty-state'
import { CardsSkeleton, Paginated, PaginationBar, StatusFilter, ConfirmDialog } from './kit'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Star, MessageSquareQuote } from 'lucide-react'

interface ReviewRow {
  id: string
  rating: number
  title: string
  body: string
  status: string
  response: string | null
  respondedAt: string | null
  createdAt: string
  lawyer: { id: string; name: string; email: string }
  client: { id: string; name: string; email: string }
  matter: { id: string; reference: string; title: string } | null
}

const STATUS_OPTIONS = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'PUBLISHED', label: 'Published' },
  { value: 'HIDDEN', label: 'Hidden' },
]

const PAGE_SIZE = 15

export function ReviewsManager() {
  const { toast } = useToast()
  const [status, setStatus] = React.useState('PENDING')
  const [page, setPage] = React.useState(1)

  const [data, setData] = React.useState<Paginated<ReviewRow> & { pendingCount: number } | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  const [responses, setResponses] = React.useState<Record<string, string>>({})
  const [confirm, setConfirm] = React.useState<{ row: ReviewRow; next: 'PUBLISHED' | 'HIDDEN' } | null>(null)
  const [busy, setBusy] = React.useState(false)

  React.useEffect(() => {
    setPage(1)
  }, [status])

  const load = React.useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) })
      if (status !== 'ALL') params.set('status', status)
      const result = await apiGet<Paginated<ReviewRow> & { pendingCount: number }>(`/api/admin/reviews?${params.toString()}`)
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load reviews')
    } finally {
      setLoading(false)
    }
  }, [status, page])

  React.useEffect(() => {
    void load()
  }, [load])

  async function moderate() {
    if (!confirm) return
    setBusy(true)
    try {
      const responseText = responses[confirm.row.id]?.trim()
      await apiPatch(`/api/admin/reviews/${confirm.row.id}`, {
        status: confirm.next,
        ...(responseText ? { response: responseText } : {}),
      })
      toast({
        title: confirm.next === 'PUBLISHED' ? 'Review published' : 'Review hidden',
        description:
          confirm.next === 'PUBLISHED'
            ? 'The review is now visible and the lawyer rating was recalculated from published reviews.'
            : 'The review is hidden from the public lawyer profile.',
      })
      setConfirm(null)
      await load()
    } catch (err) {
      toast({
        title: 'Action failed',
        description: err instanceof Error ? err.message : 'Could not moderate the review.',
        variant: 'destructive',
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {data && data.pendingCount > 0 ? (
          <p className="tnum text-sm text-ink-secondary">
            {data.pendingCount} review{data.pendingCount === 1 ? '' : 's'} pending moderation.
          </p>
        ) : (
          <p className="text-sm text-ink-secondary">Client reviews awaiting moderation or already moderated.</p>
        )}
        <StatusFilter value={status} onChange={setStatus} options={STATUS_OPTIONS} allLabel="All review statuses" />
      </div>

      {loading ? (
        <CardsSkeleton count={3} />
      ) : error ? (
        <EmptyState icon={MessageSquareQuote} title="Reviews unavailable" description={error} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={MessageSquareQuote}
          title="No reviews to moderate"
          description={
            status === 'ALL'
              ? 'No client reviews exist yet. Reviews appear after completed engagements.'
              : `No ${status.toLowerCase()} reviews right now.`
          }
        />
      ) : (
        <>
          <div className="scroll-slim max-h-[70vh] space-y-4 overflow-y-auto pr-1">
            {data.items.map((row) => (
              <article key={row.id} className="kc-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-1" aria-label={`Rated ${row.rating} out of 5`}>
                      {Array.from({ length: 5 }).map((_, index) => (
                        <Star
                          key={index}
                          className={
                            index < row.rating
                              ? 'h-4 w-4 fill-gold text-gold'
                              : 'h-4 w-4 text-hairline-strong'
                          }
                          aria-hidden="true"
                        />
                      ))}
                      <span className="tnum ml-1.5 text-xs text-ink-tertiary">{row.rating}/5</span>
                    </div>
                    <h3 className="mt-1.5 font-display text-lg text-ink">{row.title}</h3>
                    <p className="mt-0.5 text-xs text-ink-tertiary">
                      For {row.lawyer.name} ({row.lawyer.email}), by {row.client.name}
                      {row.matter ? `, matter ${row.matter.reference}` : ''}
                      , {formatDate(row.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={row.status} />
                </div>

                <p className="mt-3 whitespace-pre-line text-sm text-ink-secondary">{row.body}</p>

                <div className="mt-4 space-y-1.5">
                  <Label htmlFor={`response-${row.id}`} className="text-sm text-ink">
                    Lawyer response, shown with the review once published
                  </Label>
                  <Textarea
                    id={`response-${row.id}`}
                    value={responses[row.id] ?? row.response ?? ''}
                    onChange={(event) =>
                      setResponses((current) => ({ ...current, [row.id]: event.target.value }))
                    }
                    placeholder="Thank you for your feedback..."
                    rows={2}
                    maxLength={2000}
                  />
                  {row.respondedAt ? (
                    <p className="tnum text-xs text-ink-tertiary">Response recorded {formatDate(row.respondedAt)}.</p>
                  ) : null}
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {row.status !== 'PUBLISHED' && (
                    <Button
                      size="sm"
                      className="bg-verified text-white hover:bg-verified/90"
                      onClick={() => setConfirm({ row, next: 'PUBLISHED' })}
                    >
                      Publish
                    </Button>
                  )}
                  {row.status !== 'HIDDEN' && (
                    <Button variant="destructive" size="sm" onClick={() => setConfirm({ row, next: 'HIDDEN' })}>
                      Hide
                    </Button>
                  )}
                </div>
              </article>
            ))}
          </div>

          <PaginationBar page={data.page} pages={data.pages} total={data.total} onPage={setPage} label="reviews" />
        </>
      )}

      {confirm && (
        <ConfirmDialog
          open
          onOpenChange={(next) => {
            if (!next) setConfirm(null)
          }}
          title={confirm.next === 'PUBLISHED' ? 'Publish this review?' : 'Hide this review?'}
          description={
            confirm.next === 'PUBLISHED'
              ? 'The review becomes visible on the lawyer profile and the lawyer rating is recalculated from published reviews only. This action is recorded in the audit log.'
              : 'The review is removed from public view. The lawyer rating is left unchanged. This action is recorded in the audit log.'
          }
          confirmLabel={confirm.next === 'PUBLISHED' ? 'Publish review' : 'Hide review'}
          destructive={confirm.next === 'HIDDEN'}
          busy={busy}
          onConfirm={() => void moderate()}
        />
      )}
    </div>
  )
}
