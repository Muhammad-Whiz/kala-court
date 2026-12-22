import { cn } from '@/lib/utils'
import type { LucideIcon } from 'lucide-react'

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-hairline-strong bg-elevated px-8 py-14 text-center',
        className
      )}
    >
      {Icon ? (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-gold-tint">
          <Icon className="h-5 w-5 text-gold" aria-hidden="true" />
        </div>
      ) : null}
      <h3 className="font-display text-lg text-ink">{title}</h3>
      {description ? (
        <p className="mt-1.5 max-w-[46ch] text-sm text-ink-secondary">{description}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}
