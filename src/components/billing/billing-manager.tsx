'use client'

import * as React from 'react'
import { apiGet, apiPost, formatDate, formatMoney } from '@/lib/api-client'
import { useToast } from '@/hooks/use-toast'
import { StatusBadge } from '@/components/kala/status-badge'
import { EmptyState } from '@/components/kala/empty-state'
import { ConfirmDialog } from '@/components/admin/kit'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Check,
  CreditCard,
  FileText,
  Gauge,
  Receipt,
  ScrollText,
  ShieldQuestion,
} from 'lucide-react'

interface PlanLimitsDto {
  matters: number
  aiQueriesPerMonth: number
  storageMb: number
  documents: number
  collaborators: number
}

interface PlanDto {
  id: string
  key: string
  name: string
  audience: string
  priceMonthly: number
  currency: string
  tagline: string | null
  features: string[]
  limits: PlanLimitsDto
}

interface PaymentDto {
  id: string
  amount: number
  currency: string
  method: string
  status: string
  reference: string | null
  createdAt: string
}

interface InvoiceDto {
  id: string
  number: string
  type: string
  amount: number
  currency: string
  status: string
  issuedAt: string
  dueDate: string | null
  paidAt: string | null
  lineItems: string[]
  notes: string | null
  subscriptionId: string | null
  payments: PaymentDto[]
}

interface EntitlementsDto {
  planKey: string
  planName: string
  status: string
  limits: PlanLimitsDto
  usage: {
    matters: number
    aiQueriesThisMonth: number
    storageMb: number
    documents: number
  }
}

interface SubscriptionDto {
  id: string
  status: string
  billingCycle: string
  startedAt: string
  currentPeriodEnd: string
  autoRenew: boolean
  cancelledAt: string | null
  plan: PlanDto
}

interface BillingData {
  audience: string
  subscription: SubscriptionDto | null
  entitlements: EntitlementsDto
  invoices: InvoiceDto[]
}

const HONEST_DIALOG_NOTICE =
  'Online payment is not connected yet. Your subscription is recorded as awaiting payment and the platform team confirms activation after receiving payment.'

const METHOD_OPTIONS = [
  { value: 'BANK_TRANSFER', label: 'Bank transfer' },
  { value: 'CARD', label: 'Card' },
  { value: 'WALLET', label: 'Wallet' },
  { value: 'OTHER', label: 'Other' },
]

function isUnpaid(status: string): boolean {
  return status === 'ISSUED' || status === 'OVERDUE' || status === 'DRAFT'
}

function UsageBar({
  label,
  used,
  limit,
  unit,
}: {
  label: string
  used: number
  limit: number
  unit: string
}) {
  const percent = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0
  const over = limit > 0 && used >= limit
  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <span className="text-ink-secondary">{label}</span>
        <span className={over ? 'tnum font-medium text-crimson' : 'tnum text-ink'}>
          {used} / {limit} {unit}
          {over ? ', limit reached' : ''}
        </span>
      </div>
      <div className="mt-1.5 h-1.5 w-full rounded-full bg-surface">
        <div
          className={over ? 'h-1.5 rounded-full bg-crimson' : 'h-1.5 rounded-full bg-gold'}
          style={{ width: `${percent}%` }}
          role="progressbar"
          aria-label={label}
          aria-valuenow={used}
          aria-valuemin={0}
          aria-valuemax={limit}
        />
      </div>
    </div>
  )
}

export function BillingManager() {
  const { toast } = useToast()

  const [data, setData] = React.useState<BillingData | null>(null)
  const [plans, setPlans] = React.useState<PlanDto[] | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  const [planDialog, setPlanDialog] = React.useState<{ plan: PlanDto; mode: 'SUBSCRIBE' | 'CHANGE' } | null>(null)
  const [cancelDialog, setCancelDialog] = React.useState(false)
  const [busy, setBusy] = React.useState(false)

  const [viewInvoice, setViewInvoice] = React.useState<InvoiceDto | null>(null)
  const [payMethod, setPayMethod] = React.useState('BANK_TRANSFER')
  const [payReference, setPayReference] = React.useState('')
  const [payBusy, setPayBusy] = React.useState(false)

  const load = React.useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [subscriptionData, plansData] = await Promise.all([
        apiGet<BillingData>('/api/billing/subscription'),
        apiGet<{ plans: PlanDto[] }>('/api/billing/plans'),
      ])
      setData(subscriptionData)
      setPlans(plansData.plans)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load billing data')
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    void load()
  }, [load])

  async function submitPlan() {
    if (!planDialog) return
    setBusy(true)
    try {
      const endpoint = planDialog.mode === 'SUBSCRIBE' ? '/api/billing/subscribe' : '/api/billing/change'
      const result = await apiPost<{ invoice: { number: string } }>(endpoint, {
        planKey: planDialog.plan.key,
      })
      toast({
        title: planDialog.mode === 'SUBSCRIBE' ? 'Subscription recorded' : 'Plan change recorded',
        description: `Invoice ${result.invoice.number} was issued and is awaiting payment confirmation.`,
      })
      setPlanDialog(null)
      await load()
    } catch (err) {
      toast({
        title: 'Action failed',
        description: err instanceof Error ? err.message : 'Could not record the subscription.',
        variant: 'destructive',
      })
    } finally {
      setBusy(false)
    }
  }

  async function submitCancel() {
    setBusy(true)
    try {
      await apiPost('/api/billing/cancel')
      toast({
        title: 'Subscription cancelled',
        description: 'Your plan benefits remain available until the end of the current period.',
      })
      setCancelDialog(false)
      await load()
    } catch (err) {
      toast({
        title: 'Action failed',
        description: err instanceof Error ? err.message : 'Could not cancel the subscription.',
        variant: 'destructive',
      })
    } finally {
      setBusy(false)
    }
  }

  async function recordPayment() {
    if (!viewInvoice) return
    setPayBusy(true)
    try {
      const result = await apiPost<{ payment: { id: string } }>('/api/billing/payments', {
        invoiceId: viewInvoice.id,
        method: payMethod,
        ...(payReference.trim() ? { reference: payReference.trim() } : {}),
      })
      toast({
        title: 'Payment recorded as pending',
        description: `Reference payment ${result.payment.id} is pending verification by the platform team.`,
      })
      setPayReference('')
      const refreshed = await apiGet<BillingData>('/api/billing/subscription')
      setData(refreshed)
      const updated = refreshed.invoices.find((invoice) => invoice.id === viewInvoice.id) ?? null
      setViewInvoice(updated)
    } catch (err) {
      toast({
        title: 'Action failed',
        description: err instanceof Error ? err.message : 'Could not record the payment.',
        variant: 'destructive',
      })
    } finally {
      setPayBusy(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-6" aria-hidden="true">
        <div className="kc-card p-6">
          <div className="h-3 w-24 rounded bg-surface" />
          <div className="mt-3 h-7 w-48 rounded bg-surface" />
          <div className="mt-6 space-y-4">
            <div className="h-4 w-full rounded bg-surface" />
            <div className="h-1.5 w-full rounded bg-surface" />
            <div className="h-4 w-full rounded bg-surface" />
            <div className="h-1.5 w-full rounded bg-surface" />
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="kc-card p-6">
              <div className="h-5 w-32 rounded bg-surface" />
              <div className="mt-3 h-7 w-24 rounded bg-surface" />
              <div className="mt-4 space-y-2">
                <div className="h-3.5 w-full rounded bg-surface" />
                <div className="h-3.5 w-3/4 rounded bg-surface" />
              </div>
            </div>
          ))}
        </div>
        <div className="kc-card p-6">
          <div className="h-4 w-28 rounded bg-surface" />
          <div className="mt-4 space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-10 w-full rounded bg-surface" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <EmptyState
        icon={Receipt}
        title="Billing unavailable"
        description={error ?? 'Your billing information could not be loaded.'}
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

  const subscription = data.subscription
  const entitlements = data.entitlements
  const audiencePlans = (plans ?? []).filter((plan) => plan.audience === data.audience)
  const currentPlanKey = subscription?.plan.key ?? (entitlements.planKey === 'FREE' ? null : entitlements.planKey)

  const periodEndNote = subscription
    ? subscription.status === 'CANCELLED'
      ? `Benefits until ${formatDate(subscription.currentPeriodEnd)}`
      : subscription.status === 'PENDING_PAYMENT'
        ? 'Awaiting payment confirmation'
        : subscription.status === 'ACTIVE'
          ? `Renews ${formatDate(subscription.currentPeriodEnd)}`
          : `Period ends ${formatDate(subscription.currentPeriodEnd)}`
    : 'No billing period'

  return (
    <div className="flex flex-col gap-8">
      <section className="kc-card p-6" aria-label="Current plan">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Current plan</p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h2 className="font-display text-[26px] leading-tight text-ink">
                {subscription ? subscription.plan.name : 'Free'}
              </h2>
              <StatusBadge status={subscription ? subscription.status : 'ACTIVE'} />
            </div>
            <p className="mt-1.5 text-sm text-ink-secondary">
              {subscription
                ? `${periodEndNote}, ${subscription.autoRenew ? 'auto renew on' : 'auto renew off'}`
                : 'You are on the Free tier. Subscribe to a plan below for more matters, storage and AI queries.'}
            </p>
            {subscription && subscription.status === 'PENDING_PAYMENT' ? (
              <p className="mt-3 rounded-xl bg-pending-tint p-3 text-sm text-pending">
                Payment is pending confirmation by the platform team. Your invoice is listed below. Online payment is not connected yet.
              </p>
            ) : null}
            {subscription && subscription.status === 'CANCELLED' ? (
              <p className="mt-3 rounded-xl bg-surface p-3 text-sm text-ink-secondary">
                Subscription cancelled. Plan benefits remain available until {formatDate(subscription.currentPeriodEnd)}, then your account moves to the Free plan.
              </p>
            ) : null}
          </div>
          <div className="kc-panel min-w-[220px] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-tertiary">Price</p>
            <p className="tnum mt-1 font-display text-2xl text-ink">
              {subscription ? `${formatMoney(subscription.plan.priceMonthly, subscription.plan.currency)} / mo` : formatMoney(0)}
            </p>
            <p className="mt-1 text-xs text-ink-tertiary">
              {subscription ? subscription.billingCycle.toLowerCase() : 'No paid plan'}
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-3">
          <UsageBar label="Matters" used={entitlements.usage.matters} limit={entitlements.limits.matters} unit="" />
          <UsageBar label="Storage" used={entitlements.usage.storageMb} limit={entitlements.limits.storageMb} unit="MB" />
          <UsageBar
            label="AI queries this month"
            used={entitlements.usage.aiQueriesThisMonth}
            limit={entitlements.limits.aiQueriesPerMonth}
            unit=""
          />
        </div>
      </section>

      <section aria-label="Available plans">
        <div className="mb-4">
          <p className="eyebrow">Plans</p>
          <h2 className="mt-1 font-display text-xl text-ink">
            {data.audience === 'LAWYER' ? 'Practice plans' : 'Client plans'}
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-ink-secondary">
            Activation is confirmed manually by the platform team after payment, until online payment is enabled.
          </p>
        </div>

        {!plans ? null : audiencePlans.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title="No plans published yet"
            description="There are no active plans for your account type right now. You remain on the Free tier."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {audiencePlans.map((plan) => {
              const isCurrent = currentPlanKey === plan.key
              const canCancel = isCurrent && subscription?.status === 'ACTIVE'
              const mode: 'SUBSCRIBE' | 'CHANGE' | null =
                isCurrent
                  ? null
                  : !subscription || subscription.status === 'EXPIRED' || subscription.status === 'CANCELLED' || subscription.status === 'TRIAL'
                    ? 'SUBSCRIBE'
                    : 'CHANGE'
              return (
                <article
                  key={plan.key}
                  className={
                    isCurrent
                      ? 'kc-card flex flex-col border-gold/50 p-6 ring-1 ring-gold/40'
                      : 'kc-card kc-lift flex flex-col p-6'
                  }
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-lg text-ink">{plan.name}</h3>
                    {isCurrent ? (
                      <span className="rounded-full bg-gold-tint px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-gold">
                        Current plan
                      </span>
                    ) : null}
                  </div>
                  <p className="tnum mt-2 font-display text-[26px] leading-none text-ink">
                    {formatMoney(plan.priceMonthly, plan.currency)}
                    <span className="text-sm font-normal text-ink-tertiary"> / month</span>
                  </p>
                  {plan.tagline ? (
                    <p className="mt-2 text-sm text-ink-secondary">{plan.tagline}</p>
                  ) : null}

                  {plan.features.length > 0 ? (
                    <ul className="mt-4 space-y-2">
                      {plan.features.map((feature) => (
                        <li key={feature} className="flex items-start gap-2 text-sm text-ink-secondary">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-verified" aria-hidden="true" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  <p className="tnum mt-4 text-xs text-ink-tertiary">
                    {plan.limits.matters} matter{plan.limits.matters === 1 ? '' : 's'}, {plan.limits.storageMb} MB storage,{' '}
                    {plan.limits.aiQueriesPerMonth} AI queries / month
                  </p>

                  <div className="mt-5 flex flex-col gap-2 border-t border-hairline pt-4">
                    {isCurrent ? (
                      <p className="text-sm text-ink-secondary">
                        {subscription
                          ? `Status: ${subscription.status.replaceAll('_', ' ').toLowerCase()}. ${periodEndNote}.`
                          : 'This is your current plan.'}
                      </p>
                    ) : null}
                    {mode ? (
                      <Button
                        className={mode === 'SUBSCRIBE' ? 'bg-gold hover:bg-gold-hover text-white' : 'shrink-0'}
                        variant={mode === 'SUBSCRIBE' ? 'default' : 'outline'}
                        onClick={() => setPlanDialog({ plan, mode })}
                      >
                        {mode === 'SUBSCRIBE' ? 'Subscribe' : 'Change to this plan'}
                      </Button>
                    ) : null}
                    {canCancel ? (
                      <Button variant="outline" className="text-crimson" onClick={() => setCancelDialog(true)}>
                        Cancel subscription
                      </Button>
                    ) : null}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      <section aria-label="Invoices">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="eyebrow">Invoices</p>
            <h2 className="mt-1 font-display text-xl text-ink">Issued invoices</h2>
          </div>
          <p className="tnum text-xs text-ink-tertiary">{data.invoices.length} total</p>
        </div>

        {data.invoices.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No invoices yet"
            description="Invoices appear here when you subscribe to a plan or request billable services."
          />
        ) : (
          <div className="kc-card overflow-hidden">
            <div className="scroll-slim max-h-96 overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Number</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Type</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Amount</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Status</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Issued</TableHead>
                    <TableHead className="px-4 text-right text-[11px] uppercase tracking-wide text-ink-tertiary">View</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.invoices.map((invoice) => (
                    <TableRow key={invoice.id}>
                      <TableCell className="tnum px-4 text-xs font-medium text-ink">{invoice.number}</TableCell>
                      <TableCell className="px-4 text-xs text-ink-secondary">
                        {invoice.type.replaceAll('_', ' ')}
                      </TableCell>
                      <TableCell className="tnum px-4 text-sm font-medium text-ink">
                        {formatMoney(invoice.amount, invoice.currency)}
                      </TableCell>
                      <TableCell className="px-4">
                        <StatusBadge status={invoice.status} />
                      </TableCell>
                      <TableCell className="tnum px-4 text-xs text-ink-secondary">
                        {formatDate(invoice.issuedAt)}
                      </TableCell>
                      <TableCell className="px-4 text-right">
                        <Button variant="outline" size="sm" onClick={() => setViewInvoice(invoice)}>
                          View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </section>

      {planDialog && (
        <ConfirmDialog
          open
          onOpenChange={(next) => {
            if (!next) setPlanDialog(null)
          }}
          title={planDialog.mode === 'SUBSCRIBE' ? `Subscribe to ${planDialog.plan.name}?` : `Change to ${planDialog.plan.name}?`}
          description={HONEST_DIALOG_NOTICE}
          confirmLabel={planDialog.mode === 'SUBSCRIBE' ? 'Record subscription' : 'Record plan change'}
          busy={busy}
          onConfirm={() => void submitPlan()}
        >
          <div className="kc-panel p-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-ink-secondary">Plan</span>
              <span className="font-medium text-ink">{planDialog.plan.name}</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between">
              <span className="text-ink-secondary">Monthly price</span>
              <span className="tnum font-medium text-ink">
                {formatMoney(planDialog.plan.priceMonthly, planDialog.plan.currency)}
              </span>
            </div>
          </div>
        </ConfirmDialog>
      )}

      {cancelDialog && subscription && (
        <ConfirmDialog
          open
          onOpenChange={(next) => {
            if (!next) setCancelDialog(false)
          }}
          title="Cancel your subscription?"
          description={`Your plan benefits remain available until ${formatDate(subscription.currentPeriodEnd)}, then your account moves to the Free plan. This stops future billing.`}
          confirmLabel="Cancel subscription"
          destructive
          busy={busy}
          onConfirm={() => void submitCancel()}
        />
      )}

      <Dialog
        open={viewInvoice !== null}
        onOpenChange={(next) => {
          if (!next) {
            setViewInvoice(null)
            setPayReference('')
            setPayMethod('BANK_TRANSFER')
          }
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto scroll-slim sm:max-w-lg">
          {viewInvoice ? (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-xl text-ink">
                  Invoice <span className="tnum">{viewInvoice.number}</span>
                </DialogTitle>
                <DialogDescription>
                  {viewInvoice.type.replaceAll('_', ' ')} invoice, issued {formatDate(viewInvoice.issuedAt)}.
                  {viewInvoice.paidAt ? ` Marked paid ${formatDate(viewInvoice.paidAt)}.` : ''}
                </DialogDescription>
              </DialogHeader>

              <div className="kc-panel p-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-ink-secondary">Amount</span>
                  <span className="tnum font-medium text-ink">{formatMoney(viewInvoice.amount, viewInvoice.currency)}</span>
                </div>
                <div className="mt-2 flex items-center justify-between text-sm">
                  <span className="text-ink-secondary">Status</span>
                  <StatusBadge status={viewInvoice.status} />
                </div>
                {viewInvoice.notes ? (
                  <p className="mt-3 text-xs text-ink-tertiary">{viewInvoice.notes}</p>
                ) : null}
              </div>

              <div className="mt-1">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-tertiary">Line items</p>
                <ul className="mt-2 space-y-2">
                  {viewInvoice.lineItems.map((item, index) => {
                    const parsed = (() => {
                      try {
                        const obj = JSON.parse(item) as { description?: string; amount?: number }
                        if (obj && typeof obj.description === 'string') return obj
                      } catch {
                        /* plain string item */
                      }
                      return { description: item, amount: undefined as number | undefined }
                    })()
                    return (
                      <li key={index} className="flex items-start justify-between gap-4 text-sm">
                        <span className="text-ink">{parsed.description}</span>
                        {typeof parsed.amount === 'number' ? (
                          <span className="tnum shrink-0 text-ink">{formatMoney(parsed.amount, viewInvoice.currency)}</span>
                        ) : null}
                      </li>
                    )
                  })}
                </ul>
              </div>

              <div className="mt-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-tertiary">Payment records</p>
                {viewInvoice.payments.length === 0 ? (
                  <p className="mt-2 text-sm text-ink-secondary">No payments recorded yet.</p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {viewInvoice.payments.map((payment) => (
                      <li key={payment.id} className="kc-card flex items-center justify-between gap-3 p-3 text-sm">
                        <span>
                          <span className="text-ink">
                            {METHOD_OPTIONS.find((option) => option.value === payment.method)?.label ??
                              payment.method.replaceAll('_', ' ')}
                          </span>
                          <span className="tnum block text-xs text-ink-tertiary">
                            {formatDate(payment.createdAt)}
                            {payment.reference ? `, ref ${payment.reference}` : ''}
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-2">
                          <span className="tnum text-ink">{formatMoney(payment.amount, payment.currency)}</span>
                          <StatusBadge status={payment.status} className="text-[10px]" />
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {isUnpaid(viewInvoice.status) ? (
                <div className="mt-3 rounded-xl border border-hairline bg-surface p-4">
                  <p className="flex items-center gap-2 text-sm font-medium text-ink">
                    <ShieldQuestion className="h-4 w-4 text-pending" aria-hidden="true" />
                    Record a payment
                  </p>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Record how you paid outside the platform. The payment is stored as PENDING and verified by the team; the invoice stays issued until confirmation.
                  </p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="payment-method" className="text-xs text-ink">
                        Method
                      </Label>
                      <Select value={payMethod} onValueChange={(next) => setPayMethod(next)}>
                        <SelectTrigger id="payment-method" aria-label="Payment method">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {METHOD_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="payment-reference" className="text-xs text-ink">
                        Reference, optional
                      </Label>
                      <Input
                        id="payment-reference"
                        value={payReference}
                        onChange={(event) => setPayReference(event.target.value)}
                        placeholder="Bank slip or transaction id"
                        maxLength={120}
                      />
                    </div>
                  </div>
                  <Button
                    className="mt-3 w-full sm:w-auto"
                    onClick={() => void recordPayment()}
                    disabled={payBusy}
                  >
                    {payBusy ? 'Recording' : 'Record payment'}
                  </Button>
                </div>
              ) : null}
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <p className="flex items-center gap-2 text-xs text-ink-tertiary">
        <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
        Usage is measured live: {entitlements.usage.documents} documents stored this period.
        <ScrollText className="ml-3 h-3.5 w-3.5" aria-hidden="true" />
        Plan limits apply per billing period.
      </p>
    </div>
  )
}
