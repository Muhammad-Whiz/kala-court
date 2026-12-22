import { cn } from '@/lib/utils'

export function PublicPageHero({
  eyebrow,
  title,
  description,
  children,
  className,
}: {
  eyebrow: string
  title: string
  description?: string
  children?: React.ReactNode
  className?: string
}) {
  return (
    <section className={cn('kc-container pt-16 pb-12 md:pt-24 md:pb-16', className)}>
      <div className="max-w-3xl">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="kc-hero-heading mt-4 text-ink">{title}</h1>
        {description ? (
          <p className="mt-6 max-w-[58ch] text-[17px] leading-relaxed text-ink-secondary">
            {description}
          </p>
        ) : null}
        {children}
      </div>
    </section>
  )
}
