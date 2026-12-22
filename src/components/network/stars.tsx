import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'

// Filled star row for ratings. value is a 0 to 5 rating; half steps render
// as the lower star count, which keeps the row honest without fractional
// fills.
export function StarRating({
  value,
  size = 'sm',
  className,
}: {
  value: number
  size?: 'sm' | 'md'
  className?: string
}) {
  const dimension = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4.5 w-4.5'
  const rounded = Math.round(value)
  return (
    <span
      className={cn('inline-flex items-center gap-0.5', className)}
      role="img"
      aria-label={`Rated ${value.toFixed(1)} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((step) => (
        <Star
          key={step}
          className={cn(
            dimension,
            step <= rounded ? 'fill-gold-bright text-gold-bright' : 'text-hairline-strong'
          )}
        />
      ))}
    </span>
  )
}
