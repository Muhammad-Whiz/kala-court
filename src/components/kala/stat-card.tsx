import { cn } from '@/lib/utils'

export function StatCard({
  label,
  value,
  hint,
  accent,
  className,
}: {
  label: string
  value: string | number
  hint?: string
  accent?: boolean
  className?: string
}) {
  return (
    <div
      className={cn(
        'kc-card kc-lift p-5',
        accent && 'border-gold/40 bg-gold-tint',
        className
      )}
    >
      <p className="text-xs font-medium uppercase tracking-wide text-ink-tertiary">{label}</p>
      <p className="mt-2 font-display text-[30px] leading-none text-ink tnum">{value}</p>
      {hint ? <p className="mt-2 text-xs text-ink-secondary">{hint}</p> : null}
    </div>
  )
}
