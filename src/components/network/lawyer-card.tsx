import Link from 'next/link'
import { MapPin, Languages as LanguagesIcon, Briefcase } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatMoney } from '@/lib/api-client'
import { practiceAreaLabel } from './practice-areas'
import { VerifiedBadge } from './verified-badge'
import { StarRating } from './stars'

export interface LawyerCardData {
  id: string
  slug: string
  name: string
  headline: string | null
  city: string | null
  country: string
  specializations: string[]
  languages: string[]
  yearsExperience: number
  consultationFee: number
  currency: string
  feeStructure: string
  ratingAvg: number
  ratingCount: number
  acceptingClients: boolean
}

export function LawyerCard({
  lawyer,
  action,
  href,
  className,
}: {
  lawyer: LawyerCardData
  action?: React.ReactNode
  href?: string
  className?: string
}) {
  const profileHref = href ?? `/lawyers/${lawyer.slug}`
  const initial = lawyer.name.trim().charAt(0).toUpperCase() || 'K'
  const chips = lawyer.specializations.slice(0, 3)

  return (
    <article
      className={cn(
        'kc-card kc-lift flex h-full flex-col gap-4 p-5',
        className
      )}
    >
      <div className="flex items-start gap-3.5">
        <span
          aria-hidden="true"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-dark-canvas font-display text-lg text-gold-bright"
        >
          {initial}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="truncate font-display text-lg leading-snug text-ink">
              <Link href={profileHref} className="kc-link">
                {lawyer.name}
              </Link>
            </h3>
            <VerifiedBadge label="Verified" className="shrink-0" />
          </div>
          {lawyer.headline ? (
            <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-ink-secondary">
              {lawyer.headline}
            </p>
          ) : null}
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-tertiary">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            {lawyer.city ? `${lawyer.city}, ` : ''}
            {lawyer.country}
          </p>
        </div>
      </div>

      {chips.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {chips.map((key) => (
            <span
              key={key}
              className="rounded-full border border-hairline bg-surface px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary"
            >
              {practiceAreaLabel(key)}
            </span>
          ))}
        </div>
      ) : null}

      <div className="mt-auto flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-tertiary">
          <span className="inline-flex items-center gap-1.5">
            <LanguagesIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {lawyer.languages.length > 0 ? lawyer.languages.slice(0, 3).join(', ') : 'English'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
            {lawyer.yearsExperience > 0
              ? `${lawyer.yearsExperience} yrs experience`
              : 'Early career'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-hairline pt-3">
          <div>
            <p className="tnum text-sm font-semibold text-ink">
              {lawyer.consultationFee > 0
                ? formatMoney(lawyer.consultationFee, lawyer.currency)
                : 'Free'}
              <span className="ml-1 text-xs font-normal text-ink-tertiary">consultation</span>
            </p>
            {lawyer.ratingCount > 0 ? (
              <div className="mt-1 flex items-center gap-1.5">
                <StarRating value={lawyer.ratingAvg} />
                <span className="tnum text-[11px] text-ink-tertiary">
                  {lawyer.ratingAvg.toFixed(1)} ({lawyer.ratingCount})
                </span>
              </div>
            ) : (
              <p className="mt-1 text-[11px] text-ink-tertiary">No reviews yet</p>
            )}
          </div>
          {action ? (
            <div className="shrink-0">{action}</div>
          ) : (
            <Link
              href={profileHref}
              className="shrink-0 rounded-full border border-hairline-strong px-3.5 py-1.5 text-xs font-semibold text-ink kc-transition hover:border-gold hover:text-gold"
            >
              View profile
            </Link>
          )}
        </div>
      </div>
    </article>
  )
}
