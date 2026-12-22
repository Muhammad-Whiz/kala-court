'use client'

import * as React from 'react'
import { apiGet, apiPatch, formatDate, formatMoney } from '@/lib/api-client'
import { useToast } from '@/hooks/use-toast'
import { StatusBadge } from '@/components/kala/status-badge'
import { EmptyState } from '@/components/kala/empty-state'
import { Paginated, PaginationBar, StatusFilter, TableSkeleton, ConfirmDialog } from './kit'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { CreditCard } from 'lucide-react'

interface SubscriptionRow {
  id: string
  status: string
  billingCycle: string
  startedAt: string
  currentPeriodEnd: string
  autoRenew: boolean
  cancelledAt: string | null
  createdAt: string
  user: { id: string; name: string; email: string; role: string }
  plan: { id: string; key: string; name: string; priceMonthly: number; currency: string }
}

const STATUS_OPTIONS = [
  { value: 'PENDING_PAYMENT', label: 'Awaiting payment' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'TRIAL', label: 'Trial' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'EXPIRED', label: 'Expired' },
]

const PAGE_SIZE = 20

export function SubscriptionsManager() {
  const { toast } = useToast()
  const [status, setStatus] = React.useState('ALL')
  const [page, setPage] = React.useState(1)

  const [data, setData] = React.useState<Paginated<SubscriptionRow> | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  const [confirm, setConfirm] = React.useState<{ row: SubscriptionRow; kind: 'ACTIVATE' | 'CANCEL' } | null>(null)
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
      const result = await apiGet<Paginated<SubscriptionRow>>(`/api/admin/subscriptions?${params.toString()}`)
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load subscriptions')
    } finally {
      setLoading(false)
    }
  }, [status, page])

  React.useEffect(() => {
    void load()
  }, [load])

  async function applyStatus() {
    if (!confirm) return
    setBusy(true)
    try {
      const nextStatus = confirm.kind === 'ACTIVATE' ? 'ACTIVE' : 'CANCELLED'
      await apiPatch(`/api/admin/subscriptions/${confirm.row.id}`, { status: nextStatus })
      toast({
        title: 'Subscription updated',
        description: `${confirm.row.user.email} on ${confirm.row.plan.name} is now ${nextStatus.toLowerCase().replaceAll('_', ' ')}.`,
      })
      setConfirm(null)
      await load()
    } catch (err) {
      toast({
        title: 'Action failed',
        description: err instanceof Error ? err.message : 'Could not update the subscription.',
        variant: 'destructive',
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-xl text-sm text-ink-secondary">
          Subscriptions stay PENDING_PAYMENT until staff confirm payment received outside the platform. Activating here is the honest manual workflow.
        </p>
        <StatusFilter
          value={status}
          onChange={setStatus}
          options={STATUS_OPTIONS}
          allLabel="All subscription statuses"
        />
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <EmptyState icon={CreditCard} title="Subscriptions unavailable" description={error} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No subscriptions match"
          description="Subscriptions appear here when users request a paid plan. Nothing has been created yet for this filter."
        />
      ) : (
        <>
          <div className="kc-card overflow-hidden">
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">User</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Plan</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Status</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Period end</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Auto renew</TableHead>
                    <TableHead className="px-4 text-right text-[11px] uppercase tracking-wide text-ink-tertiary">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.items.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="px-4">
                        <span className="text-sm font-medium text-ink">{row.user.name}</span>
                        <span className="block text-xs text-ink-tertiary">{row.user.email}</span>
                      </TableCell>
                      <TableCell className="px-4">
                        <span className="text-sm text-ink">{row.plan.name}</span>
                        <span className="tnum block text-xs text-ink-tertiary">
                          {formatMoney(row.plan.priceMonthly, row.plan.currency)} / month
                        </span>
                      </TableCell>
                      <TableCell className="px-4">
                        <StatusBadge status={row.status} />
                      </TableCell>
                      <TableCell className="tnum px-4 text-sm text-ink-secondary">
                        {formatDate(row.currentPeriodEnd)}
                      </TableCell>
                      <TableCell className="px-4 text-sm text-ink-secondary">
                        {row.autoRenew ? 'On' : 'Off'}
                      </TableCell>
                      <TableCell className="px-4 text-right">
                        <div className="flex justify-end gap-2">
                          {row.status !== 'ACTIVE' && (
                            <Button variant="outline" size="sm" onClick={() => setConfirm({ row, kind: 'ACTIVATE' })}>
                              Activate
                            </Button>
                          )}
                          {row.status === 'ACTIVE' || row.status === 'PENDING_PAYMENT' || row.status === 'TRIAL' ? (
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-crimson"
                              onClick={() => setConfirm({ row, kind: 'CANCEL' })}
                            >
                              Cancel
                            </Button>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="divide-y divide-hairline md:hidden">
              {data.items.map((row) => (
                <div key={row.id} className="flex flex-col gap-2.5 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-ink">{row.user.name}</p>
                      <p className="text-xs text-ink-tertiary">{row.user.email}</p>
                    </div>
                    <StatusBadge status={row.status} />
                  </div>
                  <p className="text-sm text-ink-secondary">
                    {row.plan.name}, {formatMoney(row.plan.priceMonthly, row.plan.currency)} / month
                  </p>
                  <div className="flex flex-wrap gap-1.5 text-[11px] text-ink-secondary">
                    <span className="rounded-full bg-surface px-2 py-0.5 tnum">Period ends {formatDate(row.currentPeriodEnd)}</span>
                    <span className="rounded-full bg-surface px-2 py-0.5">Auto renew {row.autoRenew ? 'on' : 'off'}</span>
                  </div>
                  <div className="flex gap-2">
                    {row.status !== 'ACTIVE' && (
                      <Button variant="outline" size="sm" onClick={() => setConfirm({ row, kind: 'ACTIVATE' })}>
                        Activate
                      </Button>
                    )}
                    {(row.status === 'ACTIVE' || row.status === 'PENDING_PAYMENT' || row.status === 'TRIAL') && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-crimson"
                        onClick={() => setConfirm({ row, kind: 'CANCEL' })}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <PaginationBar page={data.page} pages={data.pages} total={data.total} onPage={setPage} label="subscriptions" />
        </>
      )}

      {confirm && (
        <ConfirmDialog
          open
          onOpenChange={(next) => {
            if (!next) setConfirm(null)
          }}
          title={confirm.kind === 'ACTIVATE' ? 'Activate this subscription?' : 'Cancel this subscription?'}
          description={
            confirm.kind === 'ACTIVATE'
              ? 'Confirm payment received outside the platform. Payment gateway integration is not connected yet.'
              : `The subscription for ${confirm.row.user.email} becomes CANCELLED. Plan benefits stay available until ${formatDate(confirm.row.currentPeriodEnd)}.`
          }
          confirmLabel={confirm.kind === 'ACTIVATE' ? 'Confirm payment and activate' : 'Cancel subscription'}
          destructive={confirm.kind === 'CANCEL'}
          busy={busy}
          onConfirm={() => void applyStatus()}
        />
      )}
    </div>
  )
}
