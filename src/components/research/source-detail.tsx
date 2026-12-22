'use client'

import * as React from 'react'
import { BookmarkPlus, ExternalLink, Loader2, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Separator } from '@/components/ui/separator'
import type { CollectionSummary, ResearchSourceDetail } from './research-utils'
import { TypeBadge } from './research-utils'

interface SourceDetailProps {
  source: ResearchSourceDetail
  collections: CollectionSummary[]
  addingTo: string | null
  creatingCollection: boolean
  showTitle?: boolean
  onAddToCollection: (collectionId: string) => Promise<void>
  onCreateCollectionAndSave: (name: string, description?: string) => Promise<void>
}

export function SourceDetail({
  source,
  collections,
  addingTo,
  creatingCollection,
  showTitle = true,
  onAddToCollection,
  onCreateCollectionAndSave,
}: SourceDetailProps) {
  const [popoverOpen, setPopoverOpen] = React.useState(false)
  const [newName, setNewName] = React.useState('')
  const [newDescription, setNewDescription] = React.useState('')

  async function createAndSave() {
    const trimmed = newName.trim()
    if (!trimmed || creatingCollection) return
    await onCreateCollectionAndSave(trimmed, newDescription.trim() || undefined)
    setNewName('')
    setNewDescription('')
  }

  return (
    <article aria-label={`Source: ${source.title}`} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <TypeBadge type={source.type} />
        {source.jurisdiction ? (
          <span className="rounded-full border border-hairline bg-surface px-2 py-0.5 text-[10.5px] font-medium text-ink-secondary">
            {source.jurisdiction}
          </span>
        ) : null}
        <span className="rounded-full border border-hairline bg-surface px-2 py-0.5 text-[10.5px] font-medium text-ink-secondary">
          {source.country}
        </span>
        {source.publishedYear ? (
          <span className="tnum rounded-full border border-hairline bg-surface px-2 py-0.5 text-[10.5px] font-medium text-ink-secondary">
            {source.publishedYear}
          </span>
        ) : null}
      </div>

      {showTitle ? (
        <h2 className="font-display text-[20px] leading-snug text-ink">{source.title}</h2>
      ) : null}

      {source.summary ? (
        <p className="text-[13.5px] leading-relaxed text-ink-secondary">{source.summary}</p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="rounded-lg border-hairline bg-elevated font-medium text-ink hover:border-gold/60 hover:bg-gold-tint"
            >
              <BookmarkPlus className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              Save to collection
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-72 p-0">
            <p className="px-3 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-wide text-ink-tertiary">
              Save to collection
            </p>
            {collections.length === 0 ? (
              <p className="px-3 pb-2 text-[12.5px] leading-relaxed text-ink-tertiary">
                You have no collections yet. Create one below and this source will be saved into
                it.
              </p>
            ) : (
              <div className="scroll-slim max-h-44 overflow-y-auto px-1.5 pb-1.5">
                <ul className="flex flex-col gap-0.5">
                  {collections.map((collection) => (
                    <li key={collection.id}>
                      <button
                        type="button"
                        disabled={addingTo !== null}
                        onClick={() => void onAddToCollection(collection.id)}
                        className="kc-transition flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] text-ink-secondary hover:bg-surface hover:text-ink disabled:opacity-50"
                      >
                        <span className="min-w-0 truncate">
                          <BookmarkPlus className="mr-1.5 inline h-3 w-3 text-gold" aria-hidden="true" />
                          {collection.name}
                        </span>
                        {addingTo === collection.id ? (
                          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-gold" aria-hidden="true" />
                        ) : (
                          <span className="tnum shrink-0 text-[11px] text-ink-tertiary">
                            {collection.itemCount}
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <Separator />
            <div className="flex flex-col gap-2 p-3">
              <div>
                <label htmlFor="save-new-collection-name" className="mb-1 block text-[12px] font-medium text-ink">
                  New collection
                </label>
                <Input
                  id="save-new-collection-name"
                  value={newName}
                  onChange={(event) => setNewName(event.target.value.slice(0, 100))}
                  placeholder="Collection name"
                  className="h-8 rounded-lg border-hairline bg-canvas text-[13px]"
                  maxLength={100}
                />
              </div>
              <Input
                value={newDescription}
                onChange={(event) => setNewDescription(event.target.value.slice(0, 500))}
                placeholder="Description (optional)"
                className="h-8 rounded-lg border-hairline bg-canvas text-[13px]"
                maxLength={500}
              />
              <Button
                size="sm"
                disabled={!newName.trim() || creatingCollection}
                onClick={() => void createAndSave()}
                className="h-8 rounded-lg bg-dark-canvas text-[12.5px] font-medium text-gold-bright hover:bg-dark-surface"
              >
                {creatingCollection ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Create and save
              </Button>
            </div>
          </PopoverContent>
        </Popover>

        {source.sourceUrl ? (
          <a
            href={source.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-elevated px-3 py-1.5 text-[12.5px] font-medium text-ink-secondary kc-transition hover:border-hairline-strong hover:text-ink"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            Original source
          </a>
        ) : null}
      </div>

      {source.tags.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5" aria-label="Tags">
          {source.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-surface px-2 py-0.5 text-[10.5px] text-ink-tertiary"
            >
              {tag}
            </span>
          ))}
        </div>
      ) : null}

      <Separator />

      <div className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink">
        {source.content}
      </div>

      <p className="text-[11.5px] leading-relaxed text-ink-tertiary">
        Library entries are reference information only. Always verify the current text with
        official sources and consult a licensed lawyer for advice on your matter.
      </p>
    </article>
  )
}
