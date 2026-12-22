'use client'

import * as React from 'react'
import {
  Camera,
  FileText,
  Fingerprint,
  History,
  Plus,
  Search,
  ShieldCheck,
  Video,
  Volume2,
  Package,
} from 'lucide-react'
import { PageHeader } from '@/components/kala/page-header'
import { EmptyState } from '@/components/kala/empty-state'
import { StatusBadge } from '@/components/kala/status-badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { apiGet, formatBytes, formatDate, ApiError } from '@/lib/api-client'
import { cn } from '@/lib/utils'
import { EvidenceUploadDialog } from './evidence-upload-dialog'
import { EvidenceDetailDialog } from './evidence-detail-dialog'
import {
  EVIDENCE_TYPES,
  EVIDENCE_TYPE_LABELS,
  EVIDENCE_TYPE_ICONS,
  HASH_DISCLAIMER,
  shortHash,
  type DocumentMeta,
  type EvidenceItem,
  type FolderNode,
  type MatterOption,
} from './vault-shared'

// Evidence workspace: filter chips by type, matter filter, card grid and the
// detail dialog with the chain-of-custody timeline. The hashing banner is
// factual by design: it states what fingerprinting proves and nothing more.

const FILTER_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  all: ShieldCheck,
  PHOTO: Camera,
  VIDEO: Video,
  AUDIO: Volume2,
  DOCUMENT: FileText,
  OTHER: Package,
}

export function EvidenceWorkspace({ userId }: { userId: string }) {
  const { toast } = useToast()

  const [evidence, setEvidence] = React.useState<EvidenceItem[]>([])
  const [matters, setMatters] = React.useState<MatterOption[]>([])
  const [documents, setDocuments] = React.useState<DocumentMeta[]>([])
  const [loading, setLoading] = React.useState(true)
  const [typeFilter, setTypeFilter] = React.useState('all')
  const [matterFilter, setMatterFilter] = React.useState('all')
  const [query, setQuery] = React.useState('')
  const [debouncedQuery, setDebouncedQuery] = React.useState('')
  const [uploadOpen, setUploadOpen] = React.useState(false)
  const [detailId, setDetailId] = React.useState<string | null>(null)
  const [detailOpen, setDetailOpen] = React.useState(false)

  React.useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [query])

  const loadEvidence = React.useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (typeFilter !== 'all') params.set('type', typeFilter)
    if (matterFilter !== 'all') params.set('matterId', matterFilter)
    if (debouncedQuery) params.set('q', debouncedQuery)
    try {
      const data = await apiGet<{ evidence: EvidenceItem[] }>(
        `/api/evidence?${params.toString()}`
      )
      setEvidence(data.evidence)
    } catch (err) {
      toast({
        title: 'Could not load evidence',
        description: err instanceof ApiError ? err.message : 'Reload the page to try again.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }, [typeFilter, matterFilter, debouncedQuery, toast])

  const loadMeta = React.useCallback(async () => {
    try {
      const [foldersData, docsData] = await Promise.all([
        apiGet<{ folders: FolderNode[]; matters: MatterOption[] }>('/api/folders'),
        apiGet<{ documents: DocumentMeta[] }>('/api/documents?status=ACTIVE'),
      ])
      setMatters(foldersData.matters)
      setDocuments(docsData.documents)
    } catch {
      // Filters fall back to All; the grid still works.
    }
  }, [])

  React.useEffect(() => {
    void loadEvidence()
  }, [loadEvidence])

  React.useEffect(() => {
    void loadMeta()
  }, [loadMeta])

  function patchEvidence(updated: EvidenceItem) {
    setEvidence((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
  }

  const isFiltered = typeFilter !== 'all' || matterFilter !== 'all' || Boolean(debouncedQuery)

  return (
    <>
      <PageHeader
        eyebrow="Kala Vault"
        title="Evidence"
        description="Photographs, recordings, documents and other exhibits, each with a SHA-256 fingerprint and a timestamped chain of custody."
        actions={
          <Button className="rounded-full" onClick={() => setUploadOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Add evidence
          </Button>
        }
      />

      <div
        className="mt-6 flex items-start gap-3 rounded-2xl border border-gold/30 bg-gold-tint p-4"
        role="note"
        aria-label="What hashing proves"
      >
        <Fingerprint className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
        <p className="text-sm leading-relaxed text-ink">
          <span className="font-medium">{HASH_DISCLAIMER}</span> Files are not encrypted at rest
          in this module, and a fingerprint says nothing about who created the content. Lock an
          item to record preservation intent in its chain of custody.
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="scroll-slim -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Filter by evidence type">
          {['all', ...EVIDENCE_TYPES].map((value) => {
            const Icon = FILTER_ICONS[value] ?? Package
            const active = typeFilter === value
            return (
              <button
                key={value}
                type="button"
                onClick={() => setTypeFilter(value)}
                aria-pressed={active}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium kc-transition',
                  active
                    ? 'border-gold/40 bg-gold-tint text-gold-hover'
                    : 'border-hairline bg-elevated text-ink-secondary hover:border-hairline-strong hover:text-ink'
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {value === 'all' ? 'All types' : EVIDENCE_TYPE_LABELS[value]}
              </button>
            )
          })}
        </div>
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1 md:w-56 md:flex-none">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-tertiary"
              aria-hidden="true"
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search evidence"
              aria-label="Search evidence"
              className="pl-9"
            />
          </div>
          <Select value={matterFilter} onValueChange={setMatterFilter}>
            <SelectTrigger className="w-[160px]" aria-label="Filter by matter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All matters</SelectItem>
              {matters.map((matter) => (
                <SelectItem key={matter.id} value={matter.id}>
                  {matter.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="mt-5">
        {loading && evidence.length === 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-40 w-full rounded-2xl" />
            ))}
          </div>
        ) : evidence.length === 0 ? (
          <EmptyState
            icon={Camera}
            title={isFiltered ? 'No evidence matches these filters' : 'No evidence yet'}
            description={
              isFiltered
                ? 'No item matches the current type, matter or search. Clear the filters or try different terms.'
                : 'Add your first exhibit. It will receive a SHA-256 fingerprint the moment it enters the vault, and every view, share, export and note is recorded in its chain of custody.'
            }
            action={
              isFiltered ? (
                <Button
                  variant="outline"
                  className="rounded-full"
                  onClick={() => {
                    setTypeFilter('all')
                    setMatterFilter('all')
                    setQuery('')
                  }}
                >
                  Clear filters
                </Button>
              ) : (
                <Button className="rounded-full" onClick={() => setUploadOpen(true)}>
                  Add evidence
                </Button>
              )
            }
          />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {evidence.map((item) => {
              const Icon = EVIDENCE_TYPE_ICONS[item.type] ?? Package
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setDetailId(item.id)
                      setDetailOpen(true)
                    }}
                    className="kc-card kc-lift flex w-full flex-col p-4 text-left"
                    aria-label={`Open ${item.title}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold-tint">
                        <Icon className="h-4 w-4 text-gold" aria-hidden="true" />
                      </span>
                      <StatusBadge status={item.status} />
                    </div>
                    <h3 className="mt-3 line-clamp-2 font-display text-[17px] leading-snug text-ink">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs text-ink-secondary">
                      {item.matter ? item.matter.title : 'No matter linked'}
                      {item.collectedAt ? ` : collected ${formatDate(item.collectedAt)}` : ''}
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-hairline pt-2.5">
                      <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-ink-tertiary">
                        <Fingerprint className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <code className="tnum truncate font-mono">{shortHash(item.sha256, 12)}</code>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5 text-[11px] text-ink-tertiary">
                        <History className="h-3 w-3" aria-hidden="true" />
                        <span className="tnum">{item.eventCount ?? 0}</span>
                        <span className="tnum text-ink-tertiary/70">{formatBytes(item.sizeBytes)}</span>
                      </span>
                    </div>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <EvidenceUploadDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        matters={matters}
        documents={documents}
        onCreated={() => void loadEvidence()}
      />

      <EvidenceDetailDialog
        evidenceId={detailOpen ? detailId : null}
        userId={userId}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onEvidenceChanged={patchEvidence}
      />
    </>
  )
}
