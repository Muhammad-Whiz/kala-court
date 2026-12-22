'use client'

import * as React from 'react'
import { apiGet, formatDate } from '@/lib/api-client'
import { StatusBadge } from '@/components/kala/status-badge'
import { EmptyState } from '@/components/kala/empty-state'
import { Paginated, PaginationBar, SearchInput, StatusFilter, TableSkeleton, useDebounced } from './kit'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Briefcase } from 'lucide-react'

interface MatterRow {
  id: string
  reference: string
  title: string
  status: string
  priority: string
  jurisdiction: string | null
  openedAt: string
  closedAt: string | null
  client: { id: string; name: string; email: string }
  lawyer: { id: string; name: string; email: string } | null
  practiceArea: { name: string } | null
  _count: { documents: number; hearings: number; tasks: number }
}

const STATUS_OPTIONS = [
  { value: 'INTAKE', label: 'Intake' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'ON_HOLD', label: 'On hold' },
  { value: 'HEARING_SCHEDULED', label: 'Hearing scheduled' },
  { value: 'CLOSED', label: 'Closed' },
  { value: 'ARCHIVED', label: 'Archived' },
]

const PAGE_SIZE = 20

export function MattersManager() {
  const [search, setSearch] = React.useState('')
  const [status, setStatus] = React.useState('ALL')
  const [page, setPage] = React.useState(1)
  const debouncedSearch = useDebounced(search)

  const [data, setData] = React.useState<Paginated<MatterRow> | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    setPage(1)
  }, [debouncedSearch, status])

  React.useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) })
        if (debouncedSearch.trim()) params.set('q', debouncedSearch.trim())
        if (status !== 'ALL') params.set('status', status)
        const result = await apiGet<Paginated<MatterRow>>(`/api/admin/matters?${params.toString()}`)
        if (!cancelled) setData(result)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load matters')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [debouncedSearch, status, page])

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search title, reference, client or opposing party"
          ariaLabel="Search matters"
        />
        <StatusFilter value={status} onChange={setStatus} options={STATUS_OPTIONS} allLabel="All matter statuses" />
      </div>

      {loading ? (
        <TableSkeleton rows={7} />
      ) : error ? (
        <EmptyState icon={Briefcase} title="Matters unavailable" description={error} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No matters match"
          description="Adjust the search or filters. Matters appear here as clients open them."
        />
      ) : (
        <>
          <div className="kc-card overflow-hidden">
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Reference</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Matter</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Client</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Lawyer</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Status</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Priority</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Opened</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.items.map((matter) => (
                    <TableRow key={matter.id}>
                      <TableCell className="tnum px-4 text-xs font-medium text-ink">{matter.reference}</TableCell>
                      <TableCell className="px-4">
                        <span className="block max-w-[240px] truncate text-sm font-medium text-ink">{matter.title}</span>
                        <span className="block text-xs text-ink-tertiary">
                          {matter.practiceArea?.name ?? 'No practice area'}
                          {matter.jurisdiction ? `, ${matter.jurisdiction}` : ''}
                        </span>
                      </TableCell>
                      <TableCell className="px-4">
                        <span className="text-sm text-ink">{matter.client.name}</span>
                        <span className="block text-xs text-ink-tertiary">{matter.client.email}</span>
                      </TableCell>
                      <TableCell className="px-4 text-sm text-ink-secondary">
                        {matter.lawyer ? (
                          <>
                            {matter.lawyer.name}
                            <span className="block text-xs text-ink-tertiary">{matter.lawyer.email}</span>
                          </>
                        ) : (
                          <span className="text-xs text-ink-tertiary">Not assigned</span>
                        )}
                      </TableCell>
                      <TableCell className="px-4">
                        <StatusBadge status={matter.status} />
                      </TableCell>
                      <TableCell className="px-4 text-xs text-ink-secondary">
                        {matter.priority.replaceAll('_', ' ')}
                      </TableCell>
                      <TableCell className="tnum px-4 text-xs text-ink-secondary">
                        {formatDate(matter.openedAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="divide-y divide-hairline md:hidden">
              {data.items.map((matter) => (
                <div key={matter.id} className="flex flex-col gap-2.5 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="tnum text-xs font-medium text-gold">{matter.reference}</p>
                      <p className="text-sm font-medium text-ink">{matter.title}</p>
                    </div>
                    <StatusBadge status={matter.status} />
                  </div>
                  <p className="text-xs text-ink-secondary">
                    Client: {matter.client.name}. Lawyer: {matter.lawyer ? matter.lawyer.name : 'not assigned'}.
                  </p>
                  <div className="flex flex-wrap gap-1.5 text-[11px] text-ink-secondary">
                    <span className="rounded-full bg-surface px-2 py-0.5">{matter.practiceArea?.name ?? 'No practice area'}</span>
                    <span className="rounded-full bg-surface px-2 py-0.5">{matter.priority.replaceAll('_', ' ')} priority</span>
                    <span className="rounded-full bg-surface px-2 py-0.5 tnum">Opened {formatDate(matter.openedAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <PaginationBar page={data.page} pages={data.pages} total={data.total} onPage={setPage} label="matters" />
        </>
      )}
    </div>
  )
}
