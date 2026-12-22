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
import { Search, Star } from 'lucide-react'

interface LawyerRow {
  id: string
  verificationStatus: string
  verifiedAt: string | null
  barCouncil: string | null
  barNumber: string | null
  city: string | null
  country: string
  yearsExperience: number
  specializations: string
  firmName: string | null
  ratingAvg: number
  ratingCount: number
  acceptingClients: boolean
  createdAt: string
  user: { id: string; name: string; email: string; status: string }
  _count: { credentials: number }
}

const STATUS_OPTIONS = [
  { value: 'UNVERIFIED', label: 'Unverified' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'VERIFIED', label: 'Verified' },
  { value: 'REJECTED', label: 'Rejected' },
]

const PAGE_SIZE = 20

export function LawyersManager() {
  const [search, setSearch] = React.useState('')
  const [status, setStatus] = React.useState('ALL')
  const [page, setPage] = React.useState(1)
  const debouncedSearch = useDebounced(search)

  const [data, setData] = React.useState<Paginated<LawyerRow> | null>(null)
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
        const result = await apiGet<Paginated<LawyerRow>>(`/api/admin/lawyers?${params.toString()}`)
        if (!cancelled) setData(result)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load lawyers')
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
          placeholder="Search name, email, city or bar details"
          ariaLabel="Search lawyer profiles"
        />
        <StatusFilter value={status} onChange={setStatus} options={STATUS_OPTIONS} allLabel="All verification states" />
      </div>

      {loading ? (
        <TableSkeleton rows={7} />
      ) : error ? (
        <EmptyState icon={Search} title="Lawyers unavailable" description={error} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No lawyer profiles match"
          description="Adjust the search or filters. Lawyer profiles appear here as lawyers join."
        />
      ) : (
        <>
          <div className="kc-card overflow-hidden">
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Lawyer</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Bar</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">City</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Experience</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Rating</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Verification</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Accepting</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.items.map((lawyer) => (
                    <TableRow key={lawyer.id}>
                      <TableCell className="px-4">
                        <span className="text-sm font-medium text-ink">{lawyer.user.name}</span>
                        <span className="block text-xs text-ink-tertiary">{lawyer.user.email}</span>
                        {lawyer.firmName ? (
                          <span className="block text-xs text-ink-tertiary">{lawyer.firmName}</span>
                        ) : null}
                      </TableCell>
                      <TableCell className="px-4 text-sm text-ink-secondary">
                        {lawyer.barCouncil ?? 'Not set'}
                        {lawyer.barNumber ? (
                          <span className="tnum block text-xs text-ink-tertiary">{lawyer.barNumber}</span>
                        ) : null}
                      </TableCell>
                      <TableCell className="px-4 text-sm text-ink-secondary">
                        {lawyer.city ?? 'Not set'}
                      </TableCell>
                      <TableCell className="tnum px-4 text-sm text-ink-secondary">
                        {lawyer.yearsExperience} yrs
                      </TableCell>
                      <TableCell className="px-4">
                        {lawyer.ratingCount > 0 ? (
                          <span className="flex items-center gap-1.5 text-sm text-ink">
                            <Star className="h-3.5 w-3.5 fill-gold text-gold" aria-hidden="true" />
                            <span className="tnum">{lawyer.ratingAvg.toFixed(1)}</span>
                            <span className="tnum text-xs text-ink-tertiary">({lawyer.ratingCount})</span>
                          </span>
                        ) : (
                          <span className="text-xs text-ink-tertiary">No ratings yet</span>
                        )}
                      </TableCell>
                      <TableCell className="px-4">
                        <StatusBadge status={lawyer.verificationStatus} />
                        <span className="tnum mt-1 block text-xs text-ink-tertiary">
                          {lawyer._count.credentials} credential{lawyer._count.credentials === 1 ? '' : 's'}
                        </span>
                      </TableCell>
                      <TableCell className="px-4">
                        {lawyer.acceptingClients ? (
                          <span className="inline-flex items-center gap-1.5 text-sm text-verified">
                            <span className="status-dot bg-verified" aria-hidden="true" />
                            Yes
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-sm text-ink-tertiary">
                            <span className="status-dot bg-hairline-strong" aria-hidden="true" />
                            No
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="divide-y divide-hairline md:hidden">
              {data.items.map((lawyer) => (
                <div key={lawyer.id} className="flex flex-col gap-2.5 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-ink">{lawyer.user.name}</p>
                      <p className="text-xs text-ink-tertiary">{lawyer.user.email}</p>
                    </div>
                    <StatusBadge status={lawyer.verificationStatus} />
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[11px] text-ink-secondary">
                    <span className="rounded-full bg-surface px-2 py-0.5">
                      {lawyer.barCouncil ?? 'Bar not set'}
                    </span>
                    <span className="rounded-full bg-surface px-2 py-0.5">{lawyer.city ?? 'City not set'}</span>
                    <span className="rounded-full bg-surface px-2 py-0.5 tnum">{lawyer.yearsExperience} yrs</span>
                    <span className="rounded-full bg-surface px-2 py-0.5">
                      {lawyer.acceptingClients ? 'Accepting clients' : 'Not accepting'}
                    </span>
                  </div>
                  {lawyer.ratingCount > 0 ? (
                    <p className="tnum text-xs text-ink-tertiary">
                      Rating {lawyer.ratingAvg.toFixed(1)} from {lawyer.ratingCount} review{lawyer.ratingCount === 1 ? '' : 's'}
                    </p>
                  ) : (
                    <p className="text-xs text-ink-tertiary">No ratings yet</p>
                  )}
                  <p className="text-xs text-ink-tertiary">Joined {formatDate(lawyer.createdAt)}</p>
                </div>
              ))}
            </div>
          </div>

          <PaginationBar page={data.page} pages={data.pages} total={data.total} onPage={setPage} label="lawyer profiles" />
        </>
      )}
    </div>
  )
}
