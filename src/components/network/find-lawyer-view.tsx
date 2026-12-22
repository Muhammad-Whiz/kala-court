'use client'

import * as React from 'react'
import Link from 'next/link'
import { Loader2, SearchX, Scale } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { StatusBadge } from '@/components/kala/status-badge'
import { EmptyState } from '@/components/kala/empty-state'
import { LawyerCard, type LawyerCardData } from './lawyer-card'
import { ConsultationDialog } from './consultation-dialog'
import { useToast } from '@/hooks/use-toast'
import { apiGet, formatDate, ApiError } from '@/lib/api-client'
import { COUNTRIES, LANGUAGES } from '@/lib/constants'
import { PRACTICE_AREAS } from './practice-areas'

interface ConsultationSummary {
  id: string
  topic: string
  status: string
  counterpartyName: string
  preferredDate: string
}

// In-app directory for clients. Same verified-only data as the public
// directory, with inline consultation requests and a recent activity strip.
export function FindLawyerView() {
  const { toast } = useToast()
  const [lawyers, setLawyers] = React.useState<LawyerCardData[]>([])
  const [total, setTotal] = React.useState(0)
  const [loading, setLoading] = React.useState(true)
  const [consultations, setConsultations] = React.useState<ConsultationSummary[]>([])
  const [q, setQ] = React.useState('')
  const [country, setCountry] = React.useState('all')
  const [practice, setPractice] = React.useState('all')
  const [language, setLanguage] = React.useState('all')

  const loadDirectory = React.useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (q.trim()) params.set('q', q.trim())
      if (country !== 'all') params.set('country', country)
      if (practice !== 'all') params.set('practice', practice)
      if (language !== 'all') params.set('language', language)
      const query = params.toString()
      const data = await apiGet<{ items: LawyerCardData[]; total: number }>(
        `/api/lawyers${query ? `?${query}` : ''}`
      )
      setLawyers(data.items)
      setTotal(data.total)
    } catch (err) {
      toast({
        title: 'Could not load the directory',
        description: err instanceof ApiError ? err.message : 'Please try again.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }, [q, country, practice, language, toast])

  React.useEffect(() => {
    const handle = setTimeout(loadDirectory, q ? 400 : 0)
    return () => clearTimeout(handle)
  }, [loadDirectory, q])

  React.useEffect(() => {
    apiGet<{ items: ConsultationSummary[] }>('/api/consultations')
      .then((data) => setConsultations(data.items.slice(0, 4)))
      .catch(() => setConsultations([]))
  }, [])

  const filtersActive = Boolean(q.trim()) || country !== 'all' || practice !== 'all' || language !== 'all'

  return (
    <div className="flex flex-col gap-8">
      <div className="kc-panel p-4">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <Input
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="Search name, focus, background"
            className="border-hairline-strong bg-elevated"
            aria-label="Search lawyers"
          />
          <select
            value={country}
            onChange={(event) => setCountry(event.target.value)}
            aria-label="Filter by country"
            className="h-9 rounded-md border border-hairline-strong bg-elevated px-3 text-sm text-ink"
          >
            <option value="all">All countries</option>
            {COUNTRIES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <select
            value={practice}
            onChange={(event) => setPractice(event.target.value)}
            aria-label="Filter by practice area"
            className="h-9 rounded-md border border-hairline-strong bg-elevated px-3 text-sm text-ink"
          >
            <option value="all">All practice areas</option>
            {PRACTICE_AREAS.map((area) => (
              <option key={area.key} value={area.key}>
                {area.label}
              </option>
            ))}
          </select>
          <select
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
            aria-label="Filter by language"
            className="h-9 rounded-md border border-hairline-strong bg-elevated px-3 text-sm text-ink"
          >
            <option value="all">All languages</option>
            {LANGUAGES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
        <p className="mt-3 text-xs text-ink-tertiary">
          <span className="tnum font-semibold text-ink-secondary">{total}</span>{' '}
          {total === 1 ? 'verified lawyer' : 'verified lawyers'} listed. The directory shows only
          lawyers whose bar credentials the platform team has approved.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-ink-tertiary">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Loading the verified directory
        </div>
      ) : lawyers.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={filtersActive ? 'No verified lawyers match these filters' : 'No verified lawyers listed yet'}
          description={
            filtersActive
              ? 'Try a different city, practice area or language. Only bar-verified lawyers appear here, so the list stays short until more are approved.'
              : 'Every lawyer in this directory has been manually verified by the platform team. New advocates appear here as their reviews complete.'
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {lawyers.map((lawyer) => (
            <LawyerCard
              key={lawyer.slug}
              lawyer={lawyer}
              action={
                <ConsultationDialog
                  lawyer={{ id: lawyer.id, name: lawyer.name, fee: lawyer.consultationFee, currency: lawyer.currency }}
                  label="Request consultation"
                  variant="outline"
                  buttonClassName="rounded-full border-hairline-strong"
                />
              }
            />
          ))}
        </div>
      )}

      <section aria-labelledby="my-consultations-heading" className="flex flex-col gap-3">
        <h2 id="my-consultations-heading" className="font-display text-xl text-ink">
          My consultations
        </h2>
        {consultations.length === 0 ? (
          <div className="kc-panel flex items-center gap-3 px-4 py-3.5">
            <Scale className="h-4 w-4 text-gold" aria-hidden="true" />
            <p className="text-sm text-ink-secondary">
              No consultation requests yet. Your requests and the lawyer responses will show here.
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {consultations.map((item) => (
              <li
                key={item.id}
                className="kc-card flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">{item.topic}</p>
                  <p className="text-xs text-ink-tertiary">
                    {item.counterpartyName} · requested {formatDate(item.preferredDate)}
                  </p>
                </div>
                <StatusBadge status={item.status} />
              </li>
            ))}
          </ul>
        )}
        {consultations.length > 0 ? (
          <div>
            <Button asChild variant="link" className="h-auto p-0 text-xs">
              <Link href="/dashboard/consultations">View all consultations</Link>
            </Button>
          </div>
        ) : null}
      </section>
    </div>
  )
}
