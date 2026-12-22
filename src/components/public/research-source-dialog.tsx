'use client'

import * as React from 'react'
import { Loader2, FileText, ExternalLink, BookOpen } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { apiGet, ApiError } from '@/lib/api-client'

export interface ResearchRow {
  id: string
  title: string
  type: string
  jurisdiction: string | null
  country: string
  publishedYear: number | null
  summary: string | null
}

interface SourceDetail extends ResearchRow {
  content: string
  sourceUrl: string | null
}

const TYPE_LABELS: Record<string, string> = {
  STATUTE: 'Statute',
  CASE_LAW: 'Case law reference',
  GUIDE: 'Guide',
  ARTICLE: 'Article',
  DICTIONARY: 'Dictionary',
  PROCEDURE: 'Procedure',
}

export function ResearchSourceDialog({ row }: { row: ResearchRow }) {
  const [open, setOpen] = React.useState(false)
  const [detail, setDetail] = React.useState<SourceDetail | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(false)

  async function handleOpenChange(next: boolean) {
    setOpen(next)
    if (next && !detail && !loading) {
      setLoading(true)
      setError(null)
      try {
        const data = await apiGet<SourceDetail>(`/api/public/research/sources/${row.id}`)
        setDetail(data)
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : 'The entry could not be opened. Try again in a moment.'
        )
      } finally {
        setLoading(false)
      }
    }
  }

  const paragraphs = (detail?.content ?? '')
    .split(/\n{2,}|\r\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean)

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="group flex w-full flex-col items-start gap-2 rounded-2xl border border-hairline bg-elevated p-5 text-left kc-lift hover:border-hairline-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          aria-label={`Open ${row.title}`}
        >
          <div className="flex w-full flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-gold-tint px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-gold">
              {TYPE_LABELS[row.type] ?? row.type}
            </span>
            {row.jurisdiction ? (
              <span className="text-[12px] text-ink-tertiary">{row.jurisdiction}</span>
            ) : null}
            <span className="text-[12px] text-ink-tertiary tnum">
              {[row.country, row.publishedYear].filter(Boolean).join(' · ')}
            </span>
          </div>
          <h3 className="text-[15px] font-semibold leading-snug text-ink group-hover:text-gold kc-transition">
            {row.title}
          </h3>
          {row.summary ? (
            <p className="line-clamp-2 text-[13px] leading-relaxed text-ink-secondary">
              {row.summary}
            </p>
          ) : null}
          <span className="mt-1 inline-flex items-center gap-1.5 text-[12px] font-medium text-gold">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Read the entry
          </span>
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl bg-canvas">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-gold-tint px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-gold">
              {TYPE_LABELS[row.type] ?? row.type}
            </span>
            <span className="text-[12px] text-ink-tertiary tnum">
              {[
                row.jurisdiction,
                row.country,
                row.publishedYear,
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </div>
          <DialogTitle className="font-display text-[24px] leading-snug text-ink">
            {row.title}
          </DialogTitle>
          {row.summary ? (
            <DialogDescription className="text-[14px] leading-relaxed text-ink-secondary">
              {row.summary}
            </DialogDescription>
          ) : (
            <DialogDescription className="text-[14px] text-ink-secondary">
              Reference entry from the Kala Court knowledge library.
            </DialogDescription>
          )}
        </DialogHeader>

        <div className="scroll-slim max-h-[55vh] overflow-y-auto pr-3">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-ink-secondary">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              <span className="text-sm">Loading the entry.</span>
            </div>
          ) : error ? (
            <div role="alert" className="rounded-xl border border-crimson/25 bg-crimson-tint px-4 py-3 text-[13px] text-crimson">
              {error}
            </div>
          ) : detail ? (
            <div className="space-y-4">
              {paragraphs.map((paragraph, index) => (
                <p key={index} className="text-[14px] leading-[1.75] text-ink-secondary">
                  {paragraph}
                </p>
              ))}
              {detail.sourceUrl ? (
                <a
                  href={detail.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-gold hover:text-gold-hover kc-transition"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  View the original source
                </a>
              ) : null}
            </div>
          ) : null}
        </div>

        <p className="flex items-center gap-2 border-t border-hairline pt-4 text-xs text-ink-tertiary">
          <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Library entries are legal information, not legal advice. For a matter in
          progress, consult a verified lawyer.
        </p>
      </DialogContent>
    </Dialog>
  )
}
