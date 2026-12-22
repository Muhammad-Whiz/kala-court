import { cn } from '@/lib/utils'

const STATUS_STYLES: Record<string, string> = {
  // neutral
  INTAKE: 'bg-gold-tint text-gold-hover border-gold/30',
  DRAFT: 'bg-surface text-ink-secondary border-hairline',
  // positive
  ACTIVE: 'bg-verified-tint text-verified border-verified/25',
  VERIFIED: 'bg-verified-tint text-verified border-verified/25',
  PUBLISHED: 'bg-verified-tint text-verified border-verified/25',
  APPROVED: 'bg-verified-tint text-verified border-verified/25',
  COMPLETED: 'bg-verified-tint text-verified border-verified/25',
  ACCEPTED: 'bg-verified-tint text-verified border-verified/25',
  CONFIRMED: 'bg-verified-tint text-verified border-verified/25',
  PAID: 'bg-verified-tint text-verified border-verified/25',
  DONE: 'bg-verified-tint text-verified border-verified/25',
  HELD: 'bg-verified-tint text-verified border-verified/25',
  // attention
  PENDING: 'bg-pending-tint text-pending border-pending/25',
  PENDING_VERIFICATION: 'bg-pending-tint text-pending border-pending/25',
  UNDER_REVIEW: 'bg-pending-tint text-pending border-pending/25',
  ISSUED: 'bg-pending-tint text-pending border-pending/25',
  OVERDUE: 'bg-pending-tint text-pending border-pending/25',
  SCHEDULED: 'bg-pending-tint text-pending border-pending/25',
  REQUESTED: 'bg-pending-tint text-pending border-pending/25',
  IN_PROGRESS: 'bg-pending-tint text-pending border-pending/25',
  PROPOSED: 'bg-pending-tint text-pending border-pending/25',
  SUBMITTED: 'bg-pending-tint text-pending border-pending/25',
  PENDING_PAYMENT: 'bg-pending-tint text-pending border-pending/25',
  // negative
  REJECTED: 'bg-crimson-tint text-crimson border-crimson/25',
  SUSPENDED: 'bg-crimson-tint text-crimson border-crimson/25',
  DECLINED: 'bg-crimson-tint text-crimson border-crimson/25',
  CANCELLED: 'bg-crimson-tint text-crimson border-crimson/25',
  MISSED: 'bg-crimson-tint text-crimson border-crimson/25',
  FAILED: 'bg-crimson-tint text-crimson border-crimson/25',
  UNVERIFIED: 'bg-crimson-tint text-crimson border-crimson/25',
  // calm
  CLOSED: 'bg-surface text-ink-secondary border-hairline',
  ARCHIVED: 'bg-surface text-ink-tertiary border-hairline',
  EXPIRED: 'bg-surface text-ink-tertiary border-hairline',
  TERMINATED: 'bg-surface text-ink-secondary border-hairline',
  HEARING_SCHEDULED: 'bg-gold-tint text-gold-hover border-gold/30',
  ON_HOLD: 'bg-pending-tint text-pending border-pending/25',
  TODO: 'bg-surface text-ink-secondary border-hairline',
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const style = STATUS_STYLES[status] ?? 'bg-surface text-ink-secondary border-hairline'
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide',
        style,
        className
      )}
    >
      {status.replaceAll('_', ' ').toLowerCase()}
    </span>
  )
}
