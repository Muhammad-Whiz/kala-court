import Link from 'next/link'
import Image from 'next/image'
import { cn } from '@/lib/utils'

export function Seal({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <Image
      src="/kala-monogram.svg"
      alt="Kala Court seal"
      width={size}
      height={size}
      className={cn('shrink-0', className)}
      priority
    />
  )
}

export function Wordmark({
  href = '/',
  className,
  size = 'md',
  tone = 'dark',
}: {
  href?: string
  className?: string
  size?: 'sm' | 'md' | 'lg'
  tone?: 'dark' | 'light'
}) {
  const sizes = {
    sm: 'text-[15px] tracking-[0.18em]',
    md: 'text-[17px] tracking-[0.2em]',
    lg: 'text-[22px] tracking-[0.24em]',
  }
  return (
    <Link
      href={href}
      className={cn(
        'inline-flex items-center gap-2.5 font-semibold uppercase kc-transition hover:opacity-80',
        sizes[size],
        tone === 'dark' ? 'text-ink' : 'text-white',
        className
      )}
      aria-label="Kala Court home"
    >
      <Seal size={size === 'lg' ? 34 : 26} />
      <span>
        Kala<span className="mx-1 text-gold" aria-hidden="true">|</span>Court
      </span>
    </Link>
  )
}
