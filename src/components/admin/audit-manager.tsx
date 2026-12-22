'use client'

import * as React from 'react'
import { apiGet, formatDateTime } from '@/lib/api-client'
import { EmptyState } from '@/components/kala/empty-state'
import { Paginated, PaginationBar, SearchInput, TableSkeleton, useDebounced } from './kit'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ScrollText } from 'lucide-react'

interface AuditRow {
  id: string
  action: string
  entity: string | null
  entityId: string | null
  ip: string | null
  metadata: string | null
  actorName: string
  actorEmail: string | null
  createdAt: string
}

const PAGE_SIZE = 30

function summarizeMetadata(raw: string | null): string | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>
    const parts = Object.entries(parsed)
      .filter(([, value]) => value !== null && value !== undefined)
      .map(([key, value]) => `${key}: ${typeof value === 'object' ? JSON.stringify(value) : String(value)}`)
    return parts.length > 0 ? parts.join(', ') : null
  } catch {
    return raw.length > 0 ? raw : null
  }
}

export function AuditManager() {
  const [action, setAction] = React.useState('')
  const [actor, setActor] = React.useState('')
  const [page, setPage] = React.useState(1)
  const debouncedAction = useDebounced(action)
  const debouncedActor = useDebounced(actor)

  const [data, setData] = React.useState<Paginated<AuditRow> | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    setPage(1)
  }, [debouncedAction, debouncedActor])

  React.useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) })
        if (debouncedAction.trim()) params.set('action', debouncedAction.trim())
        if (debouncedActor.trim()) params.set('q', debouncedActor.trim())
        const result = await apiGet<Paginated<AuditRow>>(`/api/admin/audit?${params.toString()}`)
        if (!cancelled) setData(result)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load audit log')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [debouncedAction, debouncedActor, page])

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={action}
          onChange={setAction}
          placeholder="Action contains, for example BILLING"
          ariaLabel="Filter by action"
        />
        <SearchInput
          value={actor}
          onChange={setActor}
          placeholder="Actor email contains"
          ariaLabel="Filter by actor email"
          className="sm:max-w-xs"
        />
      </div>

      {loading ? (
        <TableSkeleton rows={10} />
      ) : error ? (
        <EmptyState icon={ScrollText} title="Audit log unavailable" description={error} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title="No audit entries match"
          description="Platform actions are recorded automatically. Clear the filters to see the latest entries."
        />
      ) : (
        <>
          <div className="kc-card overflow-hidden">
            <div className="scroll-slim max-h-[600px] overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">When</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Actor</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Action</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Entity</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.items.map((entry) => {
                    const details = summarizeMetadata(entry.metadata)
                    return (
                      <TableRow key={entry.id}>
                        <TableCell className="tnum px-4 text-xs text-ink-secondary">
                          {formatDateTime(entry.createdAt)}
                        </TableCell>
                        <TableCell className="px-4">
                          <span className="text-sm text-ink">{entry.actorName}</span>
                          <span className="block text-xs text-ink-tertiary">{entry.actorEmail ?? 'No email'}</span>
                        </TableCell>
                        <TableCell className="px-4">
                          <span className="text-xs font-semibold uppercase tracking-wide text-gold">{entry.action}</span>
                        </TableCell>
                        <TableCell className="px-4 text-xs text-ink-secondary">
                          {entry.entity ?? 'None'}
                          {entry.entityId ? <span className="block text-ink-tertiary">{entry.entityId}</span> : null}
                        </TableCell>
                        <TableCell className="max-w-[280px] px-4">
                          <span className="block truncate text-xs text-ink-secondary" title={details ?? undefined}>
                            {details ?? 'None'}
                          </span>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </div>

          <PaginationBar page={data.page} pages={data.pages} total={data.total} onPage={setPage} label="entries" />
        </>
      )}
    </div>
  )
}
