import type { Metadata } from 'next'
import Link from 'next/link'
import { Search, Library, FileText, XCircle } from 'lucide-react'
import { db } from '@/lib/db'
import { PublicPageHero } from '@/components/public/public-page-hero'
import { CtaBand } from '@/components/public/cta-band'
import { EmptyState } from '@/components/kala/empty-state'
import { ResearchSourceDialog } from '@/components/public/research-source-dialog'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Knowledge library',
  description:
    'The public Kala Court knowledge library: reviewed statutes, guides, procedures, definitions and reference material, searchable and free to read.',
}

const TYPE_FILTERS: { value: string; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'STATUTE', label: 'Statute' },
  { value: 'GUIDE', label: 'Guide' },
  { value: 'PROCEDURE', label: 'Procedure' },
  { value: 'DICTIONARY', label: 'Dictionary' },
  { value: 'ARTICLE', label: 'Article' },
  { value: 'CASE_LAW', label: 'Case law reference' },
]

const VALID_TYPES = TYPE_FILTERS.map((filter) => filter.value).filter(Boolean)

function buildLibraryHref(type: string | null, q: string | null): string {
  const params = new URLSearchParams()
  if (type) params.set('type', type)
  if (q) params.set('q', q)
  const query = params.toString()
  return query ? `/library?${query}` : '/library'
}

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; type?: string }>
}) {
  const { q, type } = await searchParams
  const query = (q ?? '').trim()
  const activeType = type && VALID_TYPES.includes(type) ? type : null

  const where: {
    status: string
    type?: string
    OR?: { title: { contains: string }; summary: { contains: string } }[]
  } = { status: 'PUBLISHED' }
  if (activeType) where.type = activeType
  if (query) {
    where.OR = [{ title: { contains: query } }, { summary: { contains: query } }]
  }

  const entries = await db.researchSource.findMany({
    where,
    orderBy: { updatedAt: 'desc' },
    select: {
      id: true,
      title: true,
      type: true,
      jurisdiction: true,
      country: true,
      publishedYear: true,
      summary: true,
    },
  })

  return (
    <>
      <PublicPageHero
        eyebrow="Knowledge library"
        title="The legal reference shelf, open to everyone."
        description="Reviewed reference material for the Pakistani legal context: statutes, procedures, guides and definitions. Entries are published only after review and state their jurisdiction."
      >
        <form action="/library" method="get" className="mt-8 flex max-w-xl gap-2">
          {activeType ? <input type="hidden" name="type" value={activeType} /> : null}
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-tertiary"
              aria-hidden="true"
            />
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Search titles and summaries"
              aria-label="Search the library"
              className="h-11 w-full rounded-full border border-hairline-strong bg-elevated pl-10 pr-4 text-[14px] text-ink placeholder:text-ink-tertiary focus:outline-none focus:ring-2 focus:ring-gold"
            />
          </div>
          <button
            type="submit"
            className="inline-flex h-11 items-center rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground kc-transition hover:bg-gold-hover"
          >
            Search
          </button>
        </form>
      </PublicPageHero>

      <section className="kc-container pb-16 md:pb-24">
        {/* Filter chips */}
        <nav aria-label="Filter by entry type" className="flex flex-wrap items-center gap-2">
          {TYPE_FILTERS.map((filter) => {
            const active = (activeType ?? '') === filter.value
            return (
              <Link
                key={filter.value || 'all'}
                href={buildLibraryHref(filter.value || null, query || null)}
                aria-current={active ? 'page' : undefined}
                className={`rounded-full border px-4 py-1.5 text-[13px] font-medium kc-transition ${
                  active
                    ? 'border-gold bg-gold-tint text-gold'
                    : 'border-hairline bg-elevated text-ink-secondary hover:border-hairline-strong hover:text-ink'
                }`}
              >
                {filter.label}
              </Link>
            )
          })}
        </nav>

        <p className="mt-5 text-[13px] text-ink-tertiary tnum">
          {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
          {query ? (
            <>
              {' '}matching <span className="font-medium text-ink-secondary">{query}</span>
            </>
          ) : null}
          {activeType ? (
            <>
              {' '}in{' '}
              <span className="font-medium text-ink-secondary">
                {TYPE_FILTERS.find((filter) => filter.value === activeType)?.label}
              </span>
            </>
          ) : null}
        </p>

        {/* Entries */}
        {entries.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              icon={Library}
              title="No entries match this search"
              description="The library only lists what has been reviewed and published. Nothing is padded with filler entries, so an empty result here is honest. Try a different word or clear the filters."
              action={
                <Link
                  href="/library"
                  className="inline-flex items-center gap-2 rounded-full border border-hairline-strong bg-elevated px-5 py-2 text-sm font-medium text-ink kc-transition hover:border-gold hover:text-gold"
                >
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  Clear filters
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-8 grid gap-3 md:grid-cols-2">
            {entries.map((entry) => (
              <ResearchSourceDialog key={entry.id} row={entry} />
            ))}
          </div>
        )}

        <p className="mt-10 flex items-start gap-2.5 rounded-2xl bg-surface border border-hairline p-5 text-[13px] leading-relaxed text-ink-secondary">
          <FileText className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
          Library entries are legal information, not legal advice. For a matter
          in progress, consult a verified lawyer through the network.
        </p>
      </section>

      <CtaBand
        eyebrow="Inside the workspace"
        title="The library is one tab inside your matters."
        text="Registered users reach the same reference material next to their documents and can ask Kala Intelligence to explain an entry against their own facts."
        primary={{ href: '/register', label: 'Create your workspace' }}
        secondary={{ href: '/intelligence', label: 'About Kala Intelligence' }}
      />
    </>
  )
}
