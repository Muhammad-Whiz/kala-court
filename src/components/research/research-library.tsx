'use client'

import * as React from 'react'
import { BookOpen, ChevronLeft, ChevronRight, Loader2, Search, SearchX, X } from 'lucide-react'
import { EmptyState } from '@/components/kala/empty-state'
import { PageHeader } from '@/components/kala/page-header'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { apiDelete, apiGet, apiPost, ApiError } from '@/lib/api-client'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { CollectionPanel } from './collection-panel'
import { SourceDetail } from './source-detail'
import {
  TYPE_FILTERS,
  TYPE_LABELS,
  TypeBadge,
  useIsDesktop,
  type CollectionDetail,
  type CollectionSummary,
  type ResearchSourceDetail,
  type ResearchSourceListItem,
} from './research-utils'

interface SourcesListResponse {
  sources: ResearchSourceListItem[]
  page: number
  pageSize: number
  total: number
  totalPages: number
}

const PAGE_SIZE = 12

function listItemFromDetail(source: ResearchSourceDetail): ResearchSourceListItem {
  return {
    id: source.id,
    title: source.title,
    type: source.type,
    jurisdiction: source.jurisdiction,
    country: source.country,
    summary: source.summary,
    tags: source.tags,
    publishedYear: source.publishedYear,
  }
}

export function ResearchLibrary() {
  const [q, setQ] = React.useState('')
  const [debouncedQ, setDebouncedQ] = React.useState('')
  const [typeFilter, setTypeFilter] = React.useState<string | null>(null)
  const [page, setPage] = React.useState(1)

  const [listItems, setListItems] = React.useState<ResearchSourceListItem[]>([])
  const [total, setTotal] = React.useState(0)
  const [totalPages, setTotalPages] = React.useState(1)
  const [listLoading, setListLoading] = React.useState(true)

  const [collections, setCollections] = React.useState<CollectionSummary[]>([])
  const [collectionsLoading, setCollectionsLoading] = React.useState(true)
  const [activeCollectionId, setActiveCollectionId] = React.useState<string | null>(null)
  const [collectionDetail, setCollectionDetail] = React.useState<CollectionDetail | null>(null)
  const [collectionLoading, setCollectionLoading] = React.useState(false)

  const [selected, setSelected] = React.useState<ResearchSourceDetail | null>(null)
  const [detailLoading, setDetailLoading] = React.useState(false)
  const [dialogOpen, setDialogOpen] = React.useState(false)

  const [addingTo, setAddingTo] = React.useState<string | null>(null)
  const [creatingCollection, setCreatingCollection] = React.useState(false)

  const isDesktop = useIsDesktop()
  const { toast } = useToast()

  const loadCollections = React.useCallback(async () => {
    try {
      const data = await apiGet<{ collections: CollectionSummary[] }>('/api/research/collections')
      setCollections(data.collections)
    } catch (error) {
      console.error(error)
    } finally {
      setCollectionsLoading(false)
    }
  }, [])

  React.useEffect(() => {
    void loadCollections()
  }, [loadCollections])

  const loadCollection = React.useCallback(
    async (id: string, silent = false) => {
      if (!silent) setCollectionLoading(true)
      try {
        const data = await apiGet<{ collection: CollectionDetail }>(
          `/api/research/collections/${id}`
        )
        setCollectionDetail(data.collection)
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
          setActiveCollectionId(null)
          setCollectionDetail(null)
        }
        toast({
          title: 'Research library',
          description: 'The collection could not be loaded.',
          variant: 'destructive',
        })
      } finally {
        if (!silent) setCollectionLoading(false)
      }
    },
    [toast]
  )

  React.useEffect(() => {
    if (!activeCollectionId) {
      setCollectionDetail(null)
      return
    }
    void loadCollection(activeCollectionId)
  }, [activeCollectionId, loadCollection])

  // Debounced search input feeds the public sources API.
  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQ(q.trim())
      setPage(1)
    }, 400)
    return () => window.clearTimeout(timer)
  }, [q])

  React.useEffect(() => {
    let cancelled = false
    setListLoading(true)
    const params = new URLSearchParams()
    if (debouncedQ) params.set('q', debouncedQ)
    if (typeFilter) params.set('type', typeFilter)
    params.set('page', String(page))
    params.set('pageSize', String(PAGE_SIZE))

    apiGet<SourcesListResponse>(`/api/research/sources?${params.toString()}`)
      .then((data) => {
        if (cancelled) return
        setListItems(data.sources)
        setTotal(data.total)
        setTotalPages(data.totalPages)
      })
      .catch(() => {
        if (!cancelled) {
          toast({
            title: 'Research library',
            description: 'Sources could not be loaded right now. Please try again.',
            variant: 'destructive',
          })
        }
      })
      .finally(() => {
        if (!cancelled) setListLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [debouncedQ, typeFilter, page, toast])

  async function openSource(id: string, inline?: ResearchSourceDetail) {
    if (inline) {
      setSelected(inline)
      if (!isDesktop) setDialogOpen(true)
      return
    }
    if (selected?.id === id) {
      if (!isDesktop) setDialogOpen(true)
      return
    }
    setDetailLoading(true)
    try {
      const data = await apiGet<{ source: ResearchSourceDetail }>(`/api/research/sources/${id}`)
      setSelected(data.source)
      if (!isDesktop) setDialogOpen(true)
    } catch (error) {
      toast({
        title: 'Research library',
        description: 'That source could not be opened. Please try again.',
        variant: 'destructive',
      })
    } finally {
      setDetailLoading(false)
    }
  }

  async function addToCollection(collectionId: string) {
    if (!selected) return
    setAddingTo(collectionId)
    try {
      const data = await apiPost<{
        alreadySaved: boolean
        sourceTitle: string
      }>(`/api/research/collections/${collectionId}/items`, { sourceId: selected.id })
      toast({
        title: data.alreadySaved ? 'Already saved' : 'Saved',
        description: data.alreadySaved
          ? `"${data.sourceTitle}" was already in this collection.`
          : `"${data.sourceTitle}" was added to the collection.`,
      })
      await loadCollections()
      if (activeCollectionId === collectionId) {
        await loadCollection(collectionId, true)
      }
    } catch (error) {
      toast({
        title: 'Research library',
        description: error instanceof ApiError ? error.message : 'The source could not be saved.',
        variant: 'destructive',
      })
    } finally {
      setAddingTo(null)
    }
  }

  async function createCollectionAndSave(name: string, description?: string) {
    setCreatingCollection(true)
    try {
      const created = await apiPost<{ collection: CollectionSummary }>(
        '/api/research/collections',
        { name, description }
      )
      if (selected) {
        await apiPost(`/api/research/collections/${created.collection.id}/items`, {
          sourceId: selected.id,
        })
      }
      toast({
        title: 'Collection created',
        description: selected
          ? `"${name}" was created and the source was saved into it.`
          : `"${name}" was created. Save sources into it from the library.`,
      })
      await loadCollections()
    } catch (error) {
      toast({
        title: 'Research library',
        description:
          error instanceof ApiError ? error.message : 'The collection could not be created.',
        variant: 'destructive',
      })
    } finally {
      setCreatingCollection(false)
    }
  }

  async function createCollection(
    name: string,
    description?: string
  ): Promise<CollectionSummary | null> {
    try {
      const data = await apiPost<{ collection: CollectionSummary }>('/api/research/collections', {
        name,
        description,
      })
      setCollections((prev) => [data.collection, ...prev])
      toast({
        title: 'Collection created',
        description: `"${data.collection.name}" is ready. Save sources into it from the library.`,
      })
      return data.collection
    } catch (error) {
      toast({
        title: 'Research library',
        description:
          error instanceof ApiError ? error.message : 'The collection could not be created.',
        variant: 'destructive',
      })
      return null
    }
  }

  async function deleteCollection(collectionId: string) {
    try {
      await apiDelete(`/api/research/collections/${collectionId}`)
      setCollections((prev) => prev.filter((collection) => collection.id !== collectionId))
      if (activeCollectionId === collectionId) {
        setActiveCollectionId(null)
        setCollectionDetail(null)
      }
      toast({ title: 'Collection deleted' })
    } catch (error) {
      toast({
        title: 'Research library',
        description:
          error instanceof ApiError ? error.message : 'The collection could not be deleted.',
        variant: 'destructive',
      })
    }
  }

  async function removeFromCollection(sourceId: string) {
    if (!activeCollectionId) return
    try {
      await apiDelete(
        `/api/research/collections/${activeCollectionId}/items?sourceId=${encodeURIComponent(sourceId)}`
      )
      toast({ title: 'Removed', description: 'The source was removed from this collection.' })
      await loadCollection(activeCollectionId, true)
      await loadCollections()
    } catch (error) {
      toast({
        title: 'Research library',
        description:
          error instanceof ApiError ? error.message : 'The source could not be removed.',
        variant: 'destructive',
      })
    }
  }

  const collectionItems = collectionDetail
    ? collectionDetail.items.map((item) => ({
        item,
        listItem: listItemFromDetail(item.source),
      }))
    : []

  const inCollectionIds = new Set(
    collectionDetail?.items.map((item) => item.sourceId) ?? []
  )

  const detailJsx = selected ? (
    <SourceDetail
      source={selected}
      collections={collections}
      addingTo={addingTo}
      creatingCollection={creatingCollection}
      onAddToCollection={addToCollection}
      onCreateCollectionAndSave={createCollectionAndSave}
    />
  ) : null

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow="Research library"
        title="Legal research library"
        description="Published statutes, procedures, guides and reference notes. Browse the library freely, then save sources into your own collections."
      />

      <div className="grid items-start gap-5 lg:grid-cols-[250px_minmax(0,1fr)] xl:grid-cols-[250px_minmax(0,380px)_minmax(0,1fr)]">
        <aside className="order-2 lg:order-1 lg:sticky lg:top-[5.5rem]" aria-label="Collections">
          <CollectionPanel
            collections={collections}
            loading={collectionsLoading}
            activeCollectionId={activeCollectionId}
            onSelect={setActiveCollectionId}
            onCreate={createCollection}
            onDelete={deleteCollection}
          />
        </aside>

        <section className="order-1 flex min-w-0 flex-col gap-3 lg:order-2" aria-label="Source list">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-tertiary"
              aria-hidden="true"
            />
            <Input
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Search titles, summaries, content and tags"
              aria-label="Search the library"
              className="h-10 rounded-xl border-hairline bg-elevated pl-9 pr-9 text-sm"
            />
            {q ? (
              <button
                type="button"
                onClick={() => setQ('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-ink-tertiary hover:text-ink"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by type">
            <button
              type="button"
              onClick={() => {
                setTypeFilter(null)
                setPage(1)
              }}
              aria-pressed={typeFilter === null}
              className={cn(
                'kc-transition rounded-full border px-3 py-1 text-[12px] font-medium',
                typeFilter === null
                  ? 'border-dark-canvas bg-dark-canvas text-gold-bright'
                  : 'border-hairline bg-elevated text-ink-secondary hover:border-hairline-strong hover:text-ink'
              )}
            >
              All types
            </button>
            {TYPE_FILTERS.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => {
                  setTypeFilter(type)
                  setPage(1)
                }}
                aria-pressed={typeFilter === type}
                className={cn(
                  'kc-transition rounded-full border px-3 py-1 text-[12px] font-medium',
                  typeFilter === type
                    ? 'border-dark-canvas bg-dark-canvas text-gold-bright'
                    : 'border-hairline bg-elevated text-ink-secondary hover:border-hairline-strong hover:text-ink'
                )}
              >
                {TYPE_LABELS[type]}
              </button>
            ))}
          </div>

          {activeCollectionId && collectionDetail ? (
            <p className="text-[12.5px] text-ink-tertiary">
              Showing saved sources from{' '}
              <span className="font-medium text-ink">{collectionDetail.name}</span>. Choose{' '}
              <span className="font-medium text-ink">All library sources</span> to browse the full
              library.
            </p>
          ) : null}

          <div className="kc-card rounded-2xl p-3">
            <div className="scroll-slim flex max-h-[540px] min-h-[220px] flex-col gap-2 overflow-y-auto pr-1">
              {listLoading || collectionLoading ? (
                <div className="flex flex-col gap-2 p-1">
                  <Skeleton className="h-20 rounded-xl" />
                  <Skeleton className="h-20 rounded-xl" />
                  <Skeleton className="h-20 rounded-xl" />
                </div>
              ) : activeCollectionId ? (
                collectionItems.length === 0 ? (
                  <EmptyState
                    icon={BookOpen}
                    title="This collection is empty"
                    description="Open the library, choose a source and save it into this collection."
                    className="border-0 bg-transparent"
                  />
                ) : (
                  collectionItems.map(({ item, listItem }) => (
                    <div key={item.id} className="group relative">
                      <SourceListItem
                        source={listItem}
                        active={selected?.id === item.source.id}
                        onClick={() =>
                          void openSource(item.source.id, {
                            ...item.source,
                            createdAt: item.addedAt,
                          })
                        }
                      />
                      <button
                        type="button"
                        onClick={() => void removeFromCollection(item.source.id)}
                        aria-label={`Remove ${item.source.title} from this collection`}
                        className="absolute right-2.5 top-2.5 rounded-md bg-elevated p-1.5 text-ink-tertiary opacity-0 transition-opacity hover:text-crimson focus-visible:opacity-100 group-hover:opacity-100"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  ))
                )
              ) : listItems.length === 0 ? (
                <EmptyState
                  icon={SearchX}
                  title="No sources found"
                  description="Try different words, or clear the type filter to browse the whole library."
                  className="border-0 bg-transparent"
                />
              ) : (
                listItems.map((source) => (
                  <SourceListItem
                    key={source.id}
                    source={source}
                    active={selected?.id === source.id}
                    onClick={() => void openSource(source.id)}
                  />
                ))
              )}
            </div>

            {!activeCollectionId ? (
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-hairline pt-3">
                <p className="tnum text-[11.5px] text-ink-tertiary">
                  Page {page} of {totalPages}, {total} source{total === 1 ? '' : 's'}
                </p>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1 || listLoading}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                    className="h-8 rounded-lg border-hairline"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Prev
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages || listLoading}
                    onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                    className="h-8 rounded-lg border-hairline"
                    aria-label="Next page"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        </section>

        <section
          className="order-3 hidden xl:block"
          aria-label="Source detail"
        >
          <div className="kc-card scroll-slim sticky top-[5.5rem] max-h-[calc(100vh-8.5rem)] overflow-y-auto rounded-2xl p-6">
            {detailLoading ? (
              <div className="flex flex-col gap-3">
                <Skeleton className="h-5 w-40 rounded-full" />
                <Skeleton className="h-7 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-40 w-full" />
              </div>
            ) : detailJsx ? (
              detailJsx
            ) : (
              <EmptyState
                icon={BookOpen}
                title="Select a source"
                description="Choose a source from the list to read its full text here."
                className="border-0 bg-transparent py-10"
              />
            )}
          </div>
        </section>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="scroll-slim max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-lg leading-snug text-ink">
              {selected?.title ?? 'Source'}
            </DialogTitle>
            <DialogDescription className="text-[13px] leading-relaxed text-ink-secondary">
              {selected?.summary ?? 'Library source'}
            </DialogDescription>
          </DialogHeader>
          {selected ? (
            <SourceDetail
              source={selected}
              collections={collections}
              addingTo={addingTo}
              creatingCollection={creatingCollection}
              showTitle={false}
              onAddToCollection={addToCollection}
              onCreateCollectionAndSave={createCollectionAndSave}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function SourceListItem({
  source,
  active,
  onClick,
}: {
  source: ResearchSourceListItem
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'true' : undefined}
      className={cn(
        'kc-transition w-full rounded-xl border p-3.5 text-left',
        active
          ? 'border-gold/60 bg-gold-tint'
          : 'border-hairline bg-elevated hover:border-hairline-strong hover:bg-surface'
      )}
    >
      <span className="block text-[13.5px] font-medium leading-snug text-ink">
        {source.title}
      </span>
      {source.summary ? (
        <span className="mt-1 block line-clamp-2 text-[12px] leading-relaxed text-ink-secondary">
          {source.summary}
        </span>
      ) : null}
      <span className="mt-2 flex flex-wrap items-center gap-1.5">
        <TypeBadge type={source.type} />
        {source.jurisdiction ? (
          <span className="rounded-full bg-surface px-2 py-0.5 text-[10.5px] text-ink-tertiary">
            {source.jurisdiction}
          </span>
        ) : null}
        {source.publishedYear ? (
          <span className="tnum rounded-full bg-surface px-2 py-0.5 text-[10.5px] text-ink-tertiary">
            {source.publishedYear}
          </span>
        ) : null}
      </span>
    </button>
  )
}
