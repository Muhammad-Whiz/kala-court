'use client'

import * as React from 'react'
import { apiGet, formatDate, formatDateTime, formatMoney } from '@/lib/api-client'
import { StatusBadge } from '@/components/kala/status-badge'
import { EmptyState } from '@/components/kala/empty-state'
import { TableSkeleton } from './kit'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { AlertTriangle, Receipt } from 'lucide-react'

interface InvoiceRow {
  id: string
  number: string
  type: string
  amount: number
  currency: string
  status: string
  issuedAt: string
  paidAt: string | null
  user: { id: string; name: string; email: string }
  subscription: { plan: { key: string; name: string } } | null
  matter: { reference: string; title: string } | null
  payments: Array<{ id: string; status: string; method: string; createdAt: string }>
}

interface PaymentRow {
  id: string
  amount: number
  currency: string
  method: string
  status: string
  reference: string | null
  createdAt: string
  user: { id: string; name: string; email: string }
  invoice: { id: string; number: string; status: string }
}

interface PaymentsData {
  paymentProvider: string
  invoices: InvoiceRow[]
  payments: PaymentRow[]
  totals: { invoices: number; payments: number }
}

const METHOD_LABELS: Record<string, string> = {
  BANK_TRANSFER: 'Bank transfer',
  CARD: 'Card',
  WALLET: 'Wallet',
  OTHER: 'Other',
  PENDING_PROVIDER: 'Awaiting provider',
}

export function PaymentsManager() {
  const [data, setData] = React.useState<PaymentsData | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const result = await apiGet<PaymentsData>('/api/admin/payments')
        if (!cancelled) setData(result)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load payments')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [])

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <div className="kc-panel h-20 p-4" aria-hidden="true" />
        <TableSkeleton rows={6} />
        <TableSkeleton rows={4} />
      </div>
    )
  }

  if (error || !data) {
    return <EmptyState icon={Receipt} title="Payments unavailable" description={error ?? 'Payment data could not be loaded.'} />
  }

  return (
    <div className="flex flex-col gap-6">
      <div
        role="status"
        className="kc-panel flex items-start gap-3 border-pending/30 bg-pending-tint p-4"
      >
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-pending" aria-hidden="true" />
        <div>
          <p className="text-sm font-medium text-ink">No payment provider is connected.</p>
          <p className="mt-0.5 text-sm text-ink-secondary">
            Invoices are issued and payments are recorded as pending until a provider (for example Stripe or JazzCash) is configured.
          </p>
        </div>
      </div>

      <section aria-label="Invoices">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg text-ink">Invoices</h2>
          <p className="tnum text-xs text-ink-tertiary">{data.totals.invoices} total</p>
        </div>
        {data.invoices.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="No invoices yet"
            description="Invoices appear here when users subscribe to a paid plan or request billable services."
          />
        ) : (
          <div className="kc-card overflow-hidden">
            <div className="scroll-slim max-h-[520px] overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Number</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">User</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">For</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Amount</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Status</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Issued</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.invoices.map((invoice) => (
                    <TableRow key={invoice.id}>
                      <TableCell className="tnum px-4 text-xs font-medium text-ink">{invoice.number}</TableCell>
                      <TableCell className="px-4">
                        <span className="text-sm text-ink">{invoice.user.name}</span>
                        <span className="block text-xs text-ink-tertiary">{invoice.user.email}</span>
                      </TableCell>
                      <TableCell className="px-4 text-xs text-ink-secondary">
                        {invoice.subscription
                          ? `${invoice.subscription.plan.name} subscription`
                          : invoice.matter
                            ? `Matter ${invoice.matter.reference}`
                            : invoice.type.replaceAll('_', ' ')}
                      </TableCell>
                      <TableCell className="tnum px-4 text-sm font-medium text-ink">
                        {formatMoney(invoice.amount, invoice.currency)}
                      </TableCell>
                      <TableCell className="px-4">
                        <StatusBadge status={invoice.status} />
                        {invoice.payments.length > 0 ? (
                          <span className="tnum mt-1 block text-[11px] text-ink-tertiary">
                            {invoice.payments.length} payment record{invoice.payments.length === 1 ? '' : 's'}
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell className="tnum px-4 text-xs text-ink-secondary">
                        {formatDate(invoice.issuedAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </section>

      <section aria-label="Payment records">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg text-ink">Payment records</h2>
          <p className="tnum text-xs text-ink-tertiary">{data.totals.payments} total</p>
        </div>
        {data.payments.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="No payment records yet"
            description="When users record a bank transfer, card or wallet payment against an invoice it is listed here as pending."
          />
        ) : (
          <div className="kc-card overflow-hidden">
            <div className="scroll-slim max-h-[420px] overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Invoice</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">User</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Method</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Amount</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Status</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Reference</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Recorded</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.payments.map((payment) => (
                    <TableRow key={payment.id}>
                      <TableCell className="tnum px-4 text-xs font-medium text-ink">{payment.invoice.number}</TableCell>
                      <TableCell className="px-4">
                        <span className="text-sm text-ink">{payment.user.name}</span>
                        <span className="block text-xs text-ink-tertiary">{payment.user.email}</span>
                      </TableCell>
                      <TableCell className="px-4 text-xs text-ink-secondary">
                        {METHOD_LABELS[payment.method] ?? payment.method.replaceAll('_', ' ')}
                      </TableCell>
                      <TableCell className="tnum px-4 text-sm font-medium text-ink">
                        {formatMoney(payment.amount, payment.currency)}
                      </TableCell>
                      <TableCell className="px-4">
                        <StatusBadge status={payment.status} />
                      </TableCell>
                      <TableCell className="tnum px-4 text-xs text-ink-secondary">
                        {payment.reference ?? 'None'}
                      </TableCell>
                      <TableCell className="tnum px-4 text-xs text-ink-secondary">
                        {formatDateTime(payment.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
