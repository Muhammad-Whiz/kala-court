import { BadgeCheck } from 'lucide-react'
import { cn } from '@/lib/utils'

// Seal-like emerald badge used across the directory and public profiles.
export function VerifiedBadge({
  label = 'Verified',
  className,
}: {
  label?: string
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-verified/25 bg-verified-tint px-2.5 py-0.5 text-[11px] font-semibold text-verified',
        className
      )}
    >
      <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
    </span>
  )
}
