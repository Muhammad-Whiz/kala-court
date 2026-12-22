'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

export interface ResearchSourceListItem {
  id: string
  title: string
  type: string
  jurisdiction: string | null
  country: string
  summary: string | null
  tags: string[]
  publishedYear: number | null
}

export interface ResearchSourceDetail extends ResearchSourceListItem {
  sourceUrl?: string | null
  content: string
  createdAt?: string
  updatedAt?: string
}

export interface CollectionSummary {
  id: string
  name: string
  description: string | null
  isPublic: boolean
  createdAt: string
  updatedAt: string
  itemCount: number
}

export interface CollectionItem {
  id: string
  sourceId: string
  note: string | null
  addedAt: string
  source: ResearchSourceDetail
}

export interface CollectionDetail {
  id: string
  name: string
  description: string | null
  createdAt: string
  updatedAt: string
  items: CollectionItem[]
}

export const TYPE_FILTERS = [
  'STATUTE',
  'CASE_LAW',
  'GUIDE',
  'ARTICLE',
  'DICTIONARY',
  'PROCEDURE',
] as const

export const TYPE_LABELS: Record<string, string> = {
  STATUTE: 'Statute',
  CASE_LAW: 'Case law reference',
  GUIDE: 'Guide',
  ARTICLE: 'Article',
  DICTIONARY: 'Dictionary',
  PROCEDURE: 'Procedure',
}

export const TYPE_BADGE_CLASSES: Record<string, string> = {
  STATUTE: 'bg-gold-tint text-gold',
  CASE_LAW: 'bg-verified-tint text-verified',
  GUIDE: 'bg-pending-tint text-pending',
  ARTICLE: 'bg-surface text-ink-secondary border border-hairline',
  DICTIONARY: 'bg-surface text-ink-secondary border border-hairline',
  PROCEDURE: 'bg-elevated text-ink border border-hairline',
}

export function typeLabel(type: string): string {
  return TYPE_LABELS[type] ?? type
}

export function TypeBadge({ type, className }: { type: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
        TYPE_BADGE_CLASSES[type] ?? 'bg-surface text-ink-secondary border border-hairline',
        className
      )}
    >
      {typeLabel(type)}
    </span>
  )
}

// Detail panel is rendered inline only from the xl breakpoint. Below it, a
// dialog is used instead.
export function useIsDesktop(breakpoint = 1280): boolean {
  const [isDesktop, setIsDesktop] = React.useState(false)

  React.useEffect(() => {
    const query = window.matchMedia(`(min-width: ${breakpoint}px)`)
    const update = () => setIsDesktop(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [breakpoint])

  return isDesktop
}
