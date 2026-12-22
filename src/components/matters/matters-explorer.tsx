'use client'

// Client-side explorer for /dashboard/matters: status filters, search,
// paginated matter rows and the create dialog.

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Briefcase, Search, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader } from '@/components/kala/page-header'
import { EmptyState } from '@/components/kala/empty-state'
import { StatusBadge } from '@/components/kala/status-badge'
import { apiGet, ApiError, formatDate } from '@/lib/api-client'
import { useToast } from '@/hooks/use-toast'
import type {
  MatterListResponse,
  UserOption,
  PracticeAreaOption,
} from './types'
import { CreateMatterDialog } from './create-matter-dialog'

const STATUS_TABS = [
  { value: 'ALL', label: 'All' },
  { value: 'INTAKE', label: 'Intake' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'HEARING_SCHEDULED', label: 'Hearing scheduled' },
  { value: 'ON_HOLD', label: 'On hold' },
  { value: 'CLOSED', label: 'Closed' },
]

export function MattersExplorer({
  role,
  clientOptions,
  practiceAreaOptions,
}: {
  role: string
  clientOptions: UserOption[]
  practiceAreaOptions: PracticeAreaOption[]
}) {
  const isLawyer = role === 'LAWYER' || role === 'FIRM_ADMIN'
  const { toast } = useToast()

  const [status, setStatus] = useState('ALL')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState<MatterListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [createOpen, setCreateOpen] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: '20' })
      if (status !== 'ALL') params.set('status', status)
      if (debouncedSearch) params.set('q', debouncedSearch)
      const result = await apiGet<MatterListResponse>(`/api/matters?${params.toString()}`)
      setData(result)
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Could not load your matters'
      toast({
        title: 'Could not load matters',
        description: message,
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }, [status, debouncedSearch, page, toast])

  useEffect(() => {
    load()
  }, [load])

  const changeStatus = (value: string) => {
    setStatus(value)
    setPage(1)
  }

  const hasNoMattersAtAll = !loading && data && data.total === 0 && status === 'ALL' && !debouncedSearch

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Case management"
        title={isLawyer ? 'Matters' : 'My matters'}
        description={
          isLawyer
            ? 'Every case you steer: intake, hearings, deadlines and the people involved.'
            : 'Your cases in one place: status, hearings, deadlines and the lawyer on record.'
        }
        actions={
          <CreateMatterDialog
            isLawyer={isLawyer}
            clientOptions={clientOptions}
            practiceAreaOptions={practiceAreaOptions}
            open={createOpen}
            onOpenChange={setCreateOpen}
            onCreated={() => {
              setStatus('ALL')
              setDebouncedSearch('')
              setSearch('')
              setPage(1)
              load()
            }}
          />
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs value={status} onValueChange={changeStatus}>
          <TabsList className="h-auto w-full flex-wrap justify-start gap-1 sm:w-auto sm:flex-nowrap">
            {STATUS_TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value} className="shrink-0 px-3 text-xs">
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="relative lg:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-tertiary"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search title, reference or party"
            className="rounded-full pl-9"
            aria-label="Search matters"
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-3" aria-label="Loading matters">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="kc-card p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="w-full space-y-2.5">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
                <Skeleton className="h-6 w-20 shrink-0 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        hasNoMattersAtAll ? (
          <EmptyState
            icon={Briefcase}
            title={isLawyer ? 'No matters in your practice yet' : 'No matters yet'}
            description={
              isLawyer
                ? 'Matters open here once a client with an accepted consultation or active engagement is assigned. You can also open one yourself from the button above.'
                : 'Create your first matter to organise documents, deadlines and communication with your lawyer.'
            }
            action={
              <Button className="rounded-full" onClick={() => setCreateOpen(true)}>
                {isLawyer ? 'Open a matter' : 'Create a matter'}
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={Search}
            title="Nothing matches this view"
            description="No matters match the current filter or search. Try another status, or clear the search box."
            action={
              <Button
                variant="outline"
                className="rounded-full"
                onClick={() => {
                  setStatus('ALL')
                  setSearch('')
                  setPage(1)
                }}
              >
                Clear filters
              </Button>
            }
          />
        )
      ) : (
        <>
          <ul className="space-y-3">
            {data.items.map((matter) => (
              <li key={matter.id}>
                <Link
                  href={`/dashboard/matters/${matter.id}`}
                  className="kc-card kc-lift kc-transition block rounded-2xl p-4 sm:p-5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="tnum text-xs font-semibold tracking-wide text-gold">
                          {matter.reference}
                        </span>
                        <span className="text-xs text-ink-tertiary">
                          Updated {formatDate(matter.updatedAt)}
                        </span>
                      </div>
                      <h3 className="mt-1.5 truncate font-display text-lg leading-snug text-ink">
                        {matter.title}
                      </h3>
                      <p className="mt-1 text-sm text-ink-secondary">
                        {matter.practiceAreaName ?? 'Practice area not set'}
                      </p>
                      <p className="mt-1 truncate text-xs text-ink-tertiary">
                        Client: {matter.clientName ?? 'Unknown'} · Lawyer:{' '}
                        {matter.lawyerName ?? 'Not assigned'}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <StatusBadge status={matter.status} />
                      <p className="tnum text-right text-xs text-ink-tertiary">
                        <span className={matter.openDeadlineCount > 0 ? 'text-crimson' : undefined}>
                          {matter.openDeadlineCount} open {matter.openDeadlineCount === 1 ? 'deadline' : 'deadlines'}
                        </span>
                        <span className="mx-1">·</span>
                        {matter.openTaskCount} open {matter.openTaskCount === 1 ? 'task' : 'tasks'}
                      </p>
                      {matter.hearingCount > 0 ? (
                        <p className="tnum text-right text-xs text-ink-tertiary">
                          {matter.hearingCount} {matter.hearingCount === 1 ? 'hearing' : 'hearings'} on record
                        </p>
                      ) : null}
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          <div className="flex items-center justify-between gap-3">
            <p className="tnum text-xs text-ink-tertiary">
              Page {data.page} of {data.totalPages} · {data.total}{' '}
              {data.total === 1 ? 'matter' : 'matters'}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="rounded-full"
                disabled={data.page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                <ChevronLeft className="mr-1 h-4 w-4" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full"
                disabled={data.page >= data.totalPages}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      )}

      {data && data.total > 0 && data.items.some((m) => m.openDeadlineCount > 0) ? (
        <p className="flex items-center gap-2 text-xs text-ink-tertiary">
          <AlertTriangle className="h-3.5 w-3.5 text-crimson" aria-hidden="true" />
          Open deadlines are counted while their status is Open. Mark them done from the matter
          room.
        </p>
      ) : null}
    </div>
  )
}
