'use client'

import * as React from 'react'
import { apiGet } from '@/lib/api-client'
import { formatDateTime, formatMoney } from '@/lib/api-client'
import { StatCard } from '@/components/kala/stat-card'
import { EmptyState } from '@/components/kala/empty-state'
import { StatusBadge } from '@/components/kala/status-badge'
import { TableSkeleton } from './kit'
import { ScrollText, Users, Briefcase, BadgeCheck, Receipt } from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

interface OverviewData {
  users: {
    total: number
    pendingVerification: number
    byRole: Array<{ role: string; count: number }>
  }
  lawyers: {
    total: number
    verified: number
    byStatus: Array<{ status: string; count: number }>
  }
  matters: {
    total: number
    active: number
    byStatus: Array<{ status: string; count: number }>
  }
  subscriptions: {
    activeTotal: number
    byPlan: Array<{ key: string; name: string; count: number }>
  }
  invoices: {
    byStatus: Array<{ status: string; count: number; amount: number }>
  }
  contactMessages: {
    new: number
    total: number
  }
  verificationQueue: {
    open: number
  }
  recentAudit: Array<{
    id: string
    action: string
    entity: string | null
    entityId: string | null
    actorName: string
    actorEmail: string | null
    createdAt: string
    metadata: string | null
  }>
}

const ROLE_LABELS: Record<string, string> = {
  CLIENT: 'Clients',
  LAWYER: 'Lawyers',
  FIRM_ADMIN: 'Firm admins',
  INSTITUTION: 'Institutions',
  ADMIN: 'Admins',
}

export function OverviewDashboard() {
  const [data, setData] = React.useState<OverviewData | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(true)

  const load = React.useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await apiGet<OverviewData>('/api/admin/overview')
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load overview')
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    void load()
  }, [load])

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="kc-card p-5" aria-hidden="true">
              <div className="h-3 w-20 rounded bg-surface" />
              <div className="mt-3 h-8 w-16 rounded bg-surface" />
              <div className="mt-3 h-3 w-28 rounded bg-surface" />
            </div>
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="kc-card p-6" aria-hidden="true">
              <div className="h-3 w-32 rounded bg-surface" />
              <div className="mt-4 space-y-3">
                <div className="h-4 w-full rounded bg-surface" />
                <div className="h-4 w-2/3 rounded bg-surface" />
              </div>
            </div>
          ))}
        </div>
        <TableSkeleton rows={5} />
      </div>
    )
  }

  if (error || !data) {
    return (
      <EmptyState
        icon={ScrollText}
        title="Overview unavailable"
        description={error ?? 'Platform counts could not be loaded.'}
        action={
          <button
            onClick={() => void load()}
            className="rounded-full border border-hairline px-4 py-2 text-sm text-ink kc-transition hover:border-hairline-strong"
          >
            Try again
          </button>
        }
      />
    )
  }

  const maxPlanCount = Math.max(1, ...data.subscriptions.byPlan.map((row) => row.count))
  const invoiceCount = data.invoices.byStatus.reduce((sum, row) => sum + row.count, 0)

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Users"
          value={data.users.total}
          hint={
            data.users.pendingVerification > 0
              ? `${data.users.pendingVerification} awaiting verification`
              : data.users.byRole
                  .map((row) => `${ROLE_LABELS[row.role] ?? row.role}: ${row.count}`)
                  .slice(0, 2)
                  .join(', ') || 'No users yet'
          }
        />
        <StatCard
          label="Active matters"
          value={data.matters.active}
          hint={data.matters.total > 0 ? `${data.matters.total} matters on the platform` : 'No matters yet'}
        />
        <StatCard
          label="Verified lawyers"
          value={data.lawyers.verified}
          hint={
            data.lawyers.total > 0
              ? `${data.verificationQueue.open} verification request${data.verificationQueue.open === 1 ? '' : 's'} open`
              : 'No lawyer profiles yet'
          }
        />
        <StatCard
          label="Active subscriptions"
          value={data.subscriptions.activeTotal}
          hint={
            data.subscriptions.byPlan.length > 0
              ? data.subscriptions.byPlan.map((row) => `${row.name}: ${row.count}`).join(', ')
              : 'No active subscriptions yet'
          }
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="kc-card p-6" aria-label="Subscriptions by plan">
          <p className="eyebrow">Subscriptions by plan</p>
          <p className="mt-1 text-xs text-ink-tertiary">Active subscriptions only</p>
          {data.subscriptions.byPlan.length === 0 ? (
            <p className="mt-6 text-sm text-ink-secondary">
              No active subscriptions yet. Plans appear here once payments are confirmed.
            </p>
          ) : (
            <ul className="mt-5 space-y-3.5">
              {data.subscriptions.byPlan.map((row) => (
                <li key={row.key}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-ink">{row.name}</span>
                    <span className="tnum text-ink-secondary">{row.count}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full rounded-full bg-surface">
                    <div
                      className="h-1.5 rounded-full bg-gold"
                      style={{ width: `${Math.round((row.count / maxPlanCount) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="kc-card p-6" aria-label="Invoices by status">
          <p className="eyebrow">Invoices</p>
          <p className="mt-1 text-xs text-ink-tertiary">Real counts and amounts only, no revenue projections</p>
          {invoiceCount === 0 ? (
            <p className="mt-6 text-sm text-ink-secondary">No invoices have been issued yet.</p>
          ) : (
            <ul className="mt-5 space-y-3">
              {data.invoices.byStatus.map((row) => (
                <li key={row.status} className="flex items-center justify-between gap-3 text-sm">
                  <StatusBadge status={row.status} />
                  <span className="flex items-center gap-3">
                    <span className="tnum text-ink-secondary">{row.count} inv.</span>
                    <span className="tnum font-medium text-ink">{formatMoney(row.amount)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="kc-card p-6" aria-label="Operations queue">
          <p className="eyebrow">Operations</p>
          <ul className="mt-5 space-y-4 text-sm">
            <li className="flex items-center justify-between gap-3">
              <span className="text-ink-secondary">New contact messages</span>
              <span className="tnum font-medium text-ink">{data.contactMessages.new}</span>
            </li>
            <li className="flex items-center justify-between gap-3">
              <span className="text-ink-secondary">Open verification requests</span>
              <span className="tnum font-medium text-ink">{data.verificationQueue.open}</span>
            </li>
            <li className="flex items-center justify-between gap-3">
              <span className="text-ink-secondary">Users pending verification</span>
              <span className="tnum font-medium text-ink">{data.users.pendingVerification}</span>
            </li>
            <li className="flex items-center justify-between gap-3">
              <span className="text-ink-secondary">Contact messages, total</span>
              <span className="tnum font-medium text-ink">{data.contactMessages.total}</span>
            </li>
          </ul>
          <div className="mt-5 flex flex-wrap gap-1.5">
            {data.users.byRole.map((row) => (
              <span
                key={row.role}
                className="rounded-full border border-hairline bg-surface px-2.5 py-1 text-[11px] text-ink-secondary"
              >
                {ROLE_LABELS[row.role] ?? row.role}: <span className="tnum">{row.count}</span>
              </span>
            ))}
          </div>
        </section>
      </div>

      <section aria-label="Recent audit activity">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg text-ink">Recent audit activity</h2>
          <p className="text-xs text-ink-tertiary">Latest 10 entries</p>
        </div>
        {data.recentAudit.length === 0 ? (
          <EmptyState
            icon={ScrollText}
            title="No audit entries yet"
            description="Platform and billing actions are recorded here as they happen."
          />
        ) : (
          <div className="kc-card overflow-hidden">
            <div className="scroll-slim max-h-96 overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">When</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Actor</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Action</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Entity</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.recentAudit.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell className="tnum px-4 text-xs text-ink-secondary">
                        {formatDateTime(entry.createdAt)}
                      </TableCell>
                      <TableCell className="px-4">
                        <span className="text-sm text-ink">{entry.actorName}</span>
                        {entry.actorEmail ? (
                          <span className="block text-xs text-ink-tertiary">{entry.actorEmail}</span>
                        ) : null}
                      </TableCell>
                      <TableCell className="px-4">
                        <span className="text-xs font-semibold uppercase tracking-wide text-gold">
                          {entry.action}
                        </span>
                      </TableCell>
                      <TableCell className="px-4 text-xs text-ink-secondary">
                        {entry.entity ?? 'None'}
                        {entry.entityId ? <span className="block text-ink-tertiary">{entry.entityId}</span> : null}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </section>

      <div className="kc-panel flex flex-col gap-2 p-4 text-xs text-ink-secondary sm:flex-row sm:items-center sm:justify-between">
        <span className="flex items-center gap-2">
          <Users className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
          Counts update as users, matters and subscriptions change.
        </span>
        <span className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <Briefcase className="h-3.5 w-3.5 text-ink-tertiary" aria-hidden="true" /> Matters: {data.matters.total}
          </span>
          <span className="flex items-center gap-1.5">
            <BadgeCheck className="h-3.5 w-3.5 text-ink-tertiary" aria-hidden="true" /> Lawyer profiles: {data.lawyers.total}
          </span>
          <span className="flex items-center gap-1.5">
            <Receipt className="h-3.5 w-3.5 text-ink-tertiary" aria-hidden="true" /> Invoices: {invoiceCount}
          </span>
        </span>
      </div>
    </div>
  )
}
