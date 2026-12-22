import type { Metadata } from 'next'
import Link from 'next/link'
import { SiteShell } from '@/components/kala/site-shell'
import { EmptyState } from '@/components/kala/empty-state'
import { Button } from '@/components/ui/button'
import { ShieldCheck, SearchX } from 'lucide-react'
import { fetchDirectoryLawyers } from '@/components/network/directory-data'
import { DirectoryFilters } from '@/components/network/directory-filters'
import { LawyerCard } from '@/components/network/lawyer-card'
import { VerifiedBadge } from '@/components/network/verified-badge'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Find a lawyer',
  description:
    'Browse bar-verified advocates on Kala Network. Only lawyers whose credentials have been reviewed by the platform team are listed.',
}

interface SearchParamsShape {
  q?: string | string[]
  city?: string | string[]
  country?: string | string[]
  practice?: string | string[]
  language?: string | string[]
  page?: string | string[]
}

function first(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? ''
  return value ?? ''
}

export default async function FindALawyerPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsShape>
}) {
  const params = await searchParams
  const page = Math.max(1, Number.parseInt(first(params.page) || '1', 10) || 1)

  const result = await fetchDirectoryLawyers({
    q: first(params.q),
    city: first(params.city),
    country: first(params.country),
    practice: first(params.practice),
    language: first(params.language),
    page,
    pageSize: 12,
  })

  const pageParams = (targetPage: number): string => {
    const usp = new URLSearchParams()
    const q = first(params.q)
    const city = first(params.city)
    const country = first(params.country)
    const practice = first(params.practice)
    const language = first(params.language)
    if (q) usp.set('q', q)
    if (city) usp.set('city', city)
    if (country) usp.set('country', country)
    if (practice) usp.set('practice', practice)
    if (language) usp.set('language', language)
    if (targetPage > 1) usp.set('page', String(targetPage))
    const query = usp.toString()
    return query ? `/find-a-lawyer?${query}` : '/find-a-lawyer'
  }

  return (
    <SiteShell>
      <div className="kc-container py-12 md:py-16">
        {/* Editorial header */}
        <header className="max-w-[70ch]">
          <div className="flex flex-wrap items-center gap-3">
            <p className="eyebrow">Kala Network</p>
            <VerifiedBadge label="Bar credentials reviewed" />
          </div>
          <h1 className="mt-3 font-display text-[38px] leading-[1.08] tracking-tight text-ink md:text-[52px]">
            Find the right advocate
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-ink-secondary md:text-base">
            Every lawyer listed here has submitted their bar council and identity credentials, and
            the Kala Court platform team has approved them by hand. If a name is not in this
            directory, it means the review has not happened yet, not that the advocate is unqualified.
            We keep the list honest rather than long.
          </p>
        </header>

        {/* Filters */}
        <section aria-label="Directory filters" className="mt-8">
          <DirectoryFilters />
        </section>

        {/* Results meta */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-secondary" aria-live="polite">
            <span className="tnum font-semibold text-ink">{result.total}</span>{' '}
            {result.total === 1 ? 'verified lawyer' : 'verified lawyers'}
            {result.total > 0 ? ` · page ${result.page} of ${result.pageCount}` : ''}
          </p>
          {result.total > 0 ? (
            <p className="flex items-center gap-1.5 text-xs text-ink-tertiary">
              <ShieldCheck className="h-3.5 w-3.5 text-verified" aria-hidden="true" />
              All listings manually verified
            </p>
          ) : null}
        </div>

        {/* Results grid */}
        <section aria-label="Verified lawyers" className="mt-4">
          {result.items.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No verified lawyers match yet"
              description="This directory only lists advocates whose bar credentials the platform team has approved. Filters narrow it further. New lawyers appear here as reviews complete, so check back soon or create a lawyer account to join the queue."
              action={
                <Button asChild className="rounded-full px-5">
                  <Link href="/register">Register as a lawyer</Link>
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {result.items.map((lawyer) => (
                <LawyerCard key={lawyer.slug} lawyer={lawyer} />
              ))}
            </div>
          )}
        </section>

        {/* Pagination */}
        {result.pageCount > 1 ? (
          <nav aria-label="Directory pages" className="mt-8 flex items-center justify-center gap-2">
            {result.page > 1 ? (
              <Button asChild variant="outline" size="sm" className="rounded-full">
                <Link href={pageParams(result.page - 1)}>Previous</Link>
              </Button>
            ) : null}
            {Array.from({ length: result.pageCount }, (_, index) => index + 1).map((target) => (
              <Link
                key={target}
                href={pageParams(target)}
                aria-current={target === result.page ? 'page' : undefined}
                className={`tnum flex h-8 w-8 items-center justify-center rounded-full border text-xs font-medium kc-transition ${
                  target === result.page
                    ? 'border-gold bg-gold-tint text-gold-hover'
                    : 'border-hairline text-ink-secondary hover:border-hairline-strong'
                }`}
              >
                {target}
              </Link>
            ))}
            {result.page < result.pageCount ? (
              <Button asChild variant="outline" size="sm" className="rounded-full">
                <Link href={pageParams(result.page + 1)}>Next</Link>
              </Button>
            ) : null}
          </nav>
        ) : null}
      </div>
    </SiteShell>
  )
}
