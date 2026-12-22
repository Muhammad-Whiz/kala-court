'use client'

import * as React from 'react'
import { apiGet, apiPatch, formatDateTime } from '@/lib/api-client'
import { useToast } from '@/hooks/use-toast'
import { StatusBadge } from '@/components/kala/status-badge'
import { EmptyState } from '@/components/kala/empty-state'
import { CardsSkeleton, Paginated, PaginationBar, StatusFilter, ConfirmDialog } from './kit'
import { Button } from '@/components/ui/button'
import { MessageSquare, Inbox } from 'lucide-react'

interface ContactRow {
  id: string
  name: string
  email: string
  subject: string
  message: string
  status: string
  createdAt: string
}

const STATUS_OPTIONS = [
  { value: 'NEW', label: 'New' },
  { value: 'IN_REVIEW', label: 'In review' },
  { value: 'RESOLVED', label: 'Resolved' },
]

const PAGE_SIZE = 20

export function ContactManager() {
  const { toast } = useToast()
  const [status, setStatus] = React.useState('NEW')
  const [page, setPage] = React.useState(1)

  const [data, setData] = React.useState<Paginated<ContactRow> & { newCount: number } | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  const [confirm, setConfirm] = React.useState<{ row: ContactRow; next: 'IN_REVIEW' | 'RESOLVED' } | null>(null)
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
      const result = await apiGet<Paginated<ContactRow> & { newCount: number }>(`/api/admin/contact?${params.toString()}`)
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load contact messages')
    } finally {
      setLoading(false)
    }
  }, [status, page])

  React.useEffect(() => {
    void load()
  }, [load])

  async function updateStatus() {
    if (!confirm) return
    setBusy(true)
    try {
      await apiPatch(`/api/admin/contact/${confirm.row.id}`, { status: confirm.next })
      toast({
        title: 'Message updated',
        description: `The message from ${confirm.row.email} is now ${confirm.next === 'IN_REVIEW' ? 'in review' : 'resolved'}.`,
      })
      setConfirm(null)
      await load()
    } catch (err) {
      toast({
        title: 'Action failed',
        description: err instanceof Error ? err.message : 'Could not update the message.',
        variant: 'destructive',
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {data && data.newCount > 0 ? (
          <p className="tnum text-sm text-ink-secondary">{data.newCount} new message{data.newCount === 1 ? '' : 's'} awaiting a first look.</p>
        ) : (
          <p className="text-sm text-ink-secondary">Messages sent through the public contact form.</p>
        )}
        <StatusFilter value={status} onChange={setStatus} options={STATUS_OPTIONS} allLabel="All message statuses" />
      </div>

      {loading ? (
        <CardsSkeleton count={3} />
      ) : error ? (
        <EmptyState icon={Inbox} title="Messages unavailable" description={error} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No contact messages"
          description={
            status === 'ALL'
              ? 'Nothing has been sent through the public contact form yet.'
              : `No ${status.replaceAll('_', ' ').toLowerCase()} messages right now.`
          }
        />
      ) : (
        <>
          <div className="scroll-slim max-h-[70vh] space-y-4 overflow-y-auto pr-1">
            {data.items.map((row) => (
              <article key={row.id} className="kc-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-medium text-ink">{row.subject}</h3>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      {row.name}, {row.email}
                    </p>
                    <p className="tnum mt-0.5 text-xs text-ink-tertiary">{formatDateTime(row.createdAt)}</p>
                  </div>
                  <StatusBadge status={row.status} />
                </div>
                <p className="mt-3 whitespace-pre-line text-sm text-ink-secondary">{row.message}</p>
                {row.status !== 'RESOLVED' && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {row.status === 'NEW' && (
                      <Button variant="outline" size="sm" onClick={() => setConfirm({ row, next: 'IN_REVIEW' })}>
                        Mark in review
                      </Button>
                    )}
                    <Button
                      size="sm"
                      className="bg-verified text-white hover:bg-verified/90"
                      onClick={() => setConfirm({ row, next: 'RESOLVED' })}
                    >
                      Mark resolved
                    </Button>
                  </div>
                )}
              </article>
            ))}
          </div>

          <PaginationBar page={data.page} pages={data.pages} total={data.total} onPage={setPage} label="messages" />
        </>
      )}

      {confirm && (
        <ConfirmDialog
          open
          onOpenChange={(next) => {
            if (!next) setConfirm(null)
          }}
          title={confirm.next === 'RESOLVED' ? 'Mark as resolved?' : 'Move to review?'}
          description={
            confirm.next === 'RESOLVED'
              ? `The message from ${confirm.row.email} will be marked RESOLVED. This action is recorded in the audit log.`
              : `The message from ${confirm.row.email} will be marked IN_REVIEW. This action is recorded in the audit log.`
          }
          confirmLabel={confirm.next === 'RESOLVED' ? 'Mark resolved' : 'Move to review'}
          busy={busy}
          onConfirm={() => void updateStatus()}
        />
      )}
    </div>
  )
}
