'use client'

// Attachment picker for the message composer: lists my recent documents from
// the vault endpoint and lets me attach one to the message being written.

import * as React from 'react'
import { apiGet, formatBytes } from '@/lib/api-client'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ScrollArea } from '@/components/ui/scroll-area'
import { FileText, Loader2, Paperclip } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface PickedDocument {
  id: string
  name: string
}

interface DocumentOption {
  id: string
  name: string
  sizeBytes: number | null
}

export function AttachmentPicker({
  selected,
  onPick,
  onClear,
  disabled,
}: {
  selected: PickedDocument | null
  onPick: (doc: PickedDocument) => void
  onClear: () => void
  disabled?: boolean
}) {
  const [open, setOpen] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [docs, setDocs] = React.useState<DocumentOption[] | null>(null)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!open) return
    let cancelled = false
    setLoading(true)
    setError(null)
    setDocs(null)
    apiGet<unknown>('/api/documents?pageSize=8')
      .then((data) => {
        if (cancelled) return
        // The documents endpoint may wrap the list or return it directly.
        const record =
          typeof data === 'object' && data !== null
            ? (data as { documents?: unknown[]; items?: unknown[] })
            : {}
        const rawList: unknown[] = Array.isArray(data)
          ? data
          : (record.documents ?? record.items ?? [])
        const options: DocumentOption[] = []
        for (const item of rawList) {
          if (typeof item !== 'object' || item === null) continue
          const candidate = item as { id?: unknown; name?: unknown; sizeBytes?: unknown }
          if (typeof candidate.id === 'string' && typeof candidate.name === 'string') {
            options.push({
              id: candidate.id,
              name: candidate.name,
              sizeBytes:
                typeof candidate.sizeBytes === 'number' ? candidate.sizeBytes : null,
            })
          }
        }
        setDocs(options)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setError(
          err instanceof Error
            ? err.message
            : 'Could not load documents from the vault.'
        )
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [open])

  return (
    <div className="flex flex-col items-start gap-1.5">
      {selected ? (
        <div className="flex max-w-full items-center gap-2 rounded-full border border-hairline bg-gold-tint px-3 py-1.5">
          <FileText className="h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
          <span className="max-w-[180px] truncate text-xs font-medium text-ink">
            {selected.name}
          </span>
          <button
            type="button"
            onClick={onClear}
            disabled={disabled}
            className="text-xs font-semibold text-ink-tertiary kc-transition hover:text-crimson"
            aria-label={`Remove attachment ${selected.name}`}
          >
            Remove
          </button>
        </div>
      ) : null}

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={disabled}
            className="rounded-full"
            aria-label="Attach a document"
          >
            <Paperclip className="h-4 w-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-80 p-3">
          <p className="eyebrow">My recent documents</p>
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-ink-secondary">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading documents
            </div>
          ) : error ? (
            <p className="py-4 text-sm text-crimson">{error}</p>
          ) : docs !== null && docs.length === 0 ? (
            <p className="py-4 text-sm text-ink-secondary">
              No documents in your vault yet. Upload files from the vault first.
            </p>
          ) : docs !== null ? (
            <ScrollArea className="max-h-64">
              <ul className="flex flex-col gap-1 pt-2">
                {docs.map((doc) => (
                  <li key={doc.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onPick({ id: doc.id, name: doc.name })
                        setOpen(false)
                      }}
                      className={cn(
                        'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left kc-transition hover:bg-canvas',
                        selected?.id === doc.id && 'bg-gold-tint'
                      )}
                    >
                      <FileText className="h-4 w-4 shrink-0 text-ink-tertiary" aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-ink">{doc.name}</span>
                        <span className="tnum block text-[11px] text-ink-tertiary">
                          {doc.sizeBytes !== null ? formatBytes(doc.sizeBytes) : 'Size not recorded'}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </ScrollArea>
          ) : null}
        </PopoverContent>
      </Popover>
    </div>
  )
}
