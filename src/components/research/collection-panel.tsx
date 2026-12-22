'use client'

import * as React from 'react'
import { FolderOpen, Loader2, Plus, Trash2, X } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { CollectionSummary } from './research-utils'

interface CollectionPanelProps {
  collections: CollectionSummary[]
  loading: boolean
  activeCollectionId: string | null
  onSelect: (collectionId: string | null) => void
  onCreate: (name: string, description?: string) => Promise<CollectionSummary | null>
  onDelete: (collectionId: string) => Promise<void>
}

export function CollectionPanel({
  collections,
  loading,
  activeCollectionId,
  onSelect,
  onCreate,
  onDelete,
}: CollectionPanelProps) {
  const [formOpen, setFormOpen] = React.useState(false)
  const [name, setName] = React.useState('')
  const [description, setDescription] = React.useState('')
  const [creating, setCreating] = React.useState(false)
  const [pendingDelete, setPendingDelete] = React.useState<CollectionSummary | null>(null)
  const [deleting, setDeleting] = React.useState(false)

  async function submitCreate() {
    const trimmed = name.trim()
    if (!trimmed || creating) return
    setCreating(true)
    const created = await onCreate(trimmed, description.trim() || undefined)
    setCreating(false)
    if (created) {
      setName('')
      setDescription('')
      setFormOpen(false)
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return
    setDeleting(true)
    try {
      await onDelete(pendingDelete.id)
    } finally {
      setDeleting(false)
      setPendingDelete(null)
    }
  }

  return (
    <div className="kc-panel rounded-2xl p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-wide text-ink-tertiary">
          My collections
        </h2>
        <button
          type="button"
          onClick={() => setFormOpen((open) => !open)}
          aria-expanded={formOpen}
          aria-label="Create a new collection"
          className="rounded-md p-1.5 text-ink-tertiary hover:bg-elevated hover:text-gold kc-transition"
        >
          {formOpen ? <X className="h-3.5 w-3.5" aria-hidden="true" /> : <Plus className="h-3.5 w-3.5" aria-hidden="true" />}
        </button>
      </div>

      {formOpen ? (
        <form
          className="mt-3 flex flex-col gap-2 rounded-xl border border-hairline bg-elevated p-3"
          onSubmit={(event) => {
            event.preventDefault()
            void submitCreate()
          }}
        >
          <div>
            <label htmlFor="collection-name" className="mb-1 block text-[12px] font-medium text-ink">
              Name
            </label>
            <Input
              id="collection-name"
              value={name}
              onChange={(event) => setName(event.target.value.slice(0, 100))}
              placeholder="For example: Property research"
              className="h-8 rounded-lg border-hairline bg-canvas text-[13px]"
              maxLength={100}
            />
          </div>
          <div>
            <label htmlFor="collection-description" className="mb-1 block text-[12px] font-medium text-ink">
              Description <span className="font-normal text-ink-tertiary">(optional)</span>
            </label>
            <Input
              id="collection-description"
              value={description}
              onChange={(event) => setDescription(event.target.value.slice(0, 500))}
              placeholder="What is this research for?"
              className="h-8 rounded-lg border-hairline bg-canvas text-[13px]"
              maxLength={500}
            />
          </div>
          <Button
            type="submit"
            size="sm"
            disabled={!name.trim() || creating}
            className="h-8 rounded-lg bg-dark-canvas text-[12.5px] font-medium text-gold-bright hover:bg-dark-surface"
          >
            {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : null}
            Create collection
          </Button>
        </form>
      ) : null}

      <div className="mt-3 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => onSelect(null)}
          aria-current={activeCollectionId === null ? 'true' : undefined}
          className={cn(
            'kc-transition flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-[13px]',
            activeCollectionId === null
              ? 'border-gold/60 bg-gold-tint font-medium text-ink'
              : 'border-transparent bg-elevated text-ink-secondary hover:border-hairline hover:text-ink'
          )}
        >
          All library sources
        </button>

        {loading ? (
          <div className="flex flex-col gap-1.5 pt-1">
            <Skeleton className="h-9 rounded-lg" />
            <Skeleton className="h-9 rounded-lg" />
          </div>
        ) : collections.length === 0 ? (
          <div className="mt-1 rounded-lg border border-dashed border-hairline-strong px-3 py-4 text-center">
            <FolderOpen className="mx-auto h-4 w-4 text-gold" aria-hidden="true" />
            <p className="mt-1.5 text-[12px] font-medium text-ink">No collections yet</p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-tertiary">
              Create one, then save sources into it from the library.
            </p>
          </div>
        ) : (
          <div className="scroll-slim -mr-1 max-h-56 overflow-y-auto pr-1">
            <ul className="flex flex-col gap-1.5">
              {collections.map((collection) => {
                const active = collection.id === activeCollectionId
                return (
                  <li key={collection.id} className="group relative">
                    <button
                      type="button"
                      onClick={() => onSelect(collection.id)}
                      aria-current={active ? 'true' : undefined}
                      className={cn(
                        'kc-transition flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 pr-8 text-left',
                        active
                          ? 'border-gold/60 bg-gold-tint'
                          : 'border-transparent bg-elevated hover:border-hairline'
                      )}
                    >
                      <span
                        className={cn(
                          'truncate text-[13px]',
                          active ? 'font-medium text-ink' : 'text-ink-secondary'
                        )}
                      >
                        {collection.name}
                      </span>
                      <span
                        className="tnum shrink-0 rounded-full bg-surface px-1.5 py-0.5 text-[10.5px] font-semibold text-ink-secondary"
                        aria-label={`${collection.itemCount} items`}
                      >
                        {collection.itemCount}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(collection)}
                      aria-label={`Delete collection: ${collection.name}`}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-ink-tertiary opacity-0 transition-opacity hover:text-crimson focus-visible:opacity-100 group-hover:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </div>

      <AlertDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => !open && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this collection?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete
                ? `"${pendingDelete.name}" will be removed. Saved sources stay in the library.`
                : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={(event) => {
                event.preventDefault()
                void confirmDelete()
              }}
              className="bg-crimson text-white hover:bg-crimson/90"
            >
              {deleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
