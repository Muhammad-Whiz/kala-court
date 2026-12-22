import type { Metadata } from 'next'
import Link from 'next/link'
import { Landmark, MapPin, ArrowRight } from 'lucide-react'
import { PublicPageHero } from '@/components/public/public-page-hero'
import { CtaBand } from '@/components/public/cta-band'
import { db } from '@/lib/db'
import { getPreferredLocale } from '@/lib/i18n/server'
import { tFor, type DictKey } from '@/lib/i18n/dictionaries'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Court directory',
  description:
    'The courts of Pakistan on Kala Court: the Supreme Court, the Federal Shariat Court and the high courts of the provinces with their jurisdiction notes and addresses.',
}

// Display order for court levels, apex first. Levels without entries in the
// database simply do not render as a group.
const LEVEL_ORDER = ['SUPREME', 'SPECIAL', 'HIGH', 'TRIBUNAL', 'DISTRICT'] as const

const LEVEL_KEYS: Record<string, DictKey> = {
  SUPREME: 'courts.levelSupreme',
  SPECIAL: 'courts.levelSpecial',
  HIGH: 'courts.levelHigh',
  TRIBUNAL: 'courts.levelTribunal',
  DISTRICT: 'courts.levelDistrict',
}

interface CourtRow {
  id: string
  name: string
  level: string
  country: string
  province: string | null
  city: string | null
  jurisdictionNotes: string | null
  address: string | null
}

async function fetchCourts(): Promise<CourtRow[]> {
  return db.court.findMany({
    where: { active: true },
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      level: true,
      country: true,
      province: true,
      city: true,
      jurisdictionNotes: true,
      address: true,
    },
  })
}

export default async function CourtsPage() {
  const [locale, courts] = await Promise.all([getPreferredLocale(), fetchCourts()])
  const t = tFor(locale)
  const levelLabel = (level: string): string =>
    LEVEL_KEYS[level] ? t(LEVEL_KEYS[level]) : level

  const orderedLevels = LEVEL_ORDER.filter((level) =>
    courts.some((court) => court.level === level)
  )
  const otherLevels = [...new Set(courts.map((c) => c.level))].filter(
    (level) => !LEVEL_ORDER.includes(level as (typeof LEVEL_ORDER)[number])
  )
  const groups = [...orderedLevels, ...otherLevels].map((level) => ({
    level,
    label: levelLabel(level),
    courts: courts.filter((court) => court.level === level),
  }))

  const provinces = [
    ...new Set(courts.map((c) => c.province).filter((p): p is string => Boolean(p))),
  ]

  return (
    <>
      <PublicPageHero
        eyebrow={t('courts.eyebrow')}
        title={t('courts.title')}
        description={t('courts.description')}
      >
        <div className="mt-8 flex flex-wrap gap-2">
          {groups.map((group) => (
            <a
              key={group.level}
              href={`#level-${group.level}`}
              className="rounded-full border border-hairline bg-elevated px-3.5 py-1.5 text-[12.5px] font-medium text-ink-secondary kc-transition hover:border-gold hover:text-gold"
            >
              {group.label} ({group.courts.length})
            </a>
          ))}
        </div>
      </PublicPageHero>

      {/* Province coverage strip, computed from the directory rows. */}
      <section className="kc-container pt-10">
        <div className="rounded-2xl bg-surface border border-hairline p-6">
          <p className="eyebrow text-ink-tertiary">{t('courts.coverage')}</p>
          <div className="mt-4 flex flex-wrap gap-x-8 gap-y-3">
            {provinces.map((province) => {
              const count = courts.filter((c) => c.province === province).length
              return (
                <div key={province} className="flex items-baseline gap-2">
                  <span className="font-display text-[22px] text-gold tnum">{count}</span>
                  <span className="text-[13px] text-ink-secondary">{province}</span>
                </div>
              )
            })}
            <div className="flex items-baseline gap-2">
              <span className="font-display text-[22px] text-gold tnum">{courts.length}</span>
              <span className="text-[13px] text-ink-secondary">{t('courts.total')}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Court groups */}
      <section className="kc-container pb-16 md:pb-24">
        {groups.map((group) => (
          <div key={group.level} id={`level-${group.level}`} className="scroll-mt-24 pt-12">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold-tint">
                <Landmark className="h-[18px] w-[18px] text-gold" aria-hidden="true" />
              </div>
              <h2 className="font-display text-[26px] leading-tight text-ink">{group.label}</h2>
              <span className="rounded-full border border-hairline bg-elevated px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink-tertiary tnum">
                {group.courts.length}
              </span>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {group.courts.map((court) => (
                <article key={court.id} className="kc-card kc-lift p-6 md:p-7">
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="font-display text-[21px] leading-snug text-ink">
                      {court.name}
                    </h3>
                    <span className="shrink-0 rounded-full bg-gold-tint px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-gold-hover">
                      {levelLabel(court.level)}
                    </span>
                  </div>

                  <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-[13px] text-ink-tertiary">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{[court.city, court.province].filter(Boolean).join(', ')}</span>
                    {court.address && court.address !== court.city ? (
                      <span> · {court.address}</span>
                    ) : null}
                  </p>

                  {court.jurisdictionNotes ? (
                    <div className="mt-4 border-t border-hairline pt-4">
                      <p className="eyebrow text-ink-tertiary">{t('courts.jurisdiction')}</p>
                      <p className="mt-2 text-[14px] leading-relaxed text-ink-secondary">
                        {court.jurisdictionNotes}
                      </p>
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          </div>
        ))}

        <div className="mt-12 rounded-2xl bg-surface border border-hairline p-6 md:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-[64ch] text-sm leading-relaxed text-ink-secondary">
              {t('courts.scopeNote')}
            </p>
            <Link
              href="/find-a-lawyer"
              className="inline-flex shrink-0 items-center gap-2 text-sm font-medium text-gold hover:text-gold-hover kc-transition"
            >
              {t('courts.findLawyerCta')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow={t('courts.ctaEyebrow')}
        title={t('courts.ctaTitle')}
        text={t('courts.ctaText')}
        primary={{ href: '/register', label: t('courts.ctaPrimary') }}
        secondary={{ href: '/practice-areas', label: t('courts.ctaSecondary') }}
      />
    </>
  )
}
