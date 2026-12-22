'use client'

import * as React from 'react'
import { FolderPlus, Search, UploadCloud } from 'lucide-react'
import { PageHeader } from '@/components/kala/page-header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import {
  apiGet,
  apiPost,
  apiPatch,
  apiDelete,
  ApiError,
} from '@/lib/api-client'
import { DocumentTable } from './document-table'
import { FolderTree } from './folder-tree'
import { StorageCard } from './storage-card'
import { UploadDialog } from './upload-dialog'
import { DocumentDetailsDialog } from './document-details-dialog'
import { ShareLinksPanel } from './share-links-panel'
import {
  DOCUMENT_CATEGORIES,
  CATEGORY_LABELS,
  type DocumentMeta,
  type FolderNode,
  type MatterOption,
  type VaultStats,
} from './vault-shared'

// Three-region documents workspace: folder tree on the left, file table in
// the middle, storage meter at the top. All data flows through the vault API
// routes; nothing is faked and empty states are honest.

export function DocumentsWorkspace({ userId }: { userId: string }) {
  const { toast } = useToast()

  const [stats, setStats] = React.useState<VaultStats | null>(null)
  const [folders, setFolders] = React.useState<FolderNode[]>([])
  const [matters, setMatters] = React.useState<MatterOption[]>([])
  const [documents, setDocuments] = React.useState<DocumentMeta[]>([])
  const [loadingTable, setLoadingTable] = React.useState(true)
  const [loadingMeta, setLoadingMeta] = React.useState(true)

  const [activeFolderId, setActiveFolderId] = React.useState<string | null>(null)
  const [query, setQuery] = React.useState('')
  const [debouncedQuery, setDebouncedQuery] = React.useState('')
  const [category, setCategory] = React.useState('all')
  const [statusFilter, setStatusFilter] = React.useState('all')

  const [uploadOpen, setUploadOpen] = React.useState(false)
  const [detailsDoc, setDetailsDoc] = React.useState<DocumentMeta | null>(null)
  const [detailsOpen, setDetailsOpen] = React.useState(false)
  const [shareDoc, setShareDoc] = React.useState<DocumentMeta | null>(null)
  const [shareOpen, setShareOpen] = React.useState(false)

  const [newFolderOpen, setNewFolderOpen] = React.useState(false)
  const [newFolderParent, setNewFolderParent] = React.useState<string | null>(null)
  const [newFolderName, setNewFolderName] = React.useState('')
  const [newFolderMatter, setNewFolderMatter] = React.useState('none')
  const [creatingFolder, setCreatingFolder] = React.useState(false)
  const [deleteFolder, setDeleteFolder] = React.useState<FolderNode | null>(null)

  const [pendingDelete, setPendingDelete] = React.useState<DocumentMeta | null>(null)
  const [deleting, setDeleting] = React.useState(false)

  // Debounce the search box so typing does not hammer the list endpoint.
  React.useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [query])

  const loadMeta = React.useCallback(async () => {
    try {
      const data = await apiGet<{ folders: FolderNode[]; matters: MatterOption[] }>(
        '/api/folders'
      )
      setFolders(data.folders)
      setMatters(data.matters)
    } catch {
      // Meta panel failures stay silent: the table still works.
    } finally {
      setLoadingMeta(false)
    }
  }, [])

  const loadStats = React.useCallback(async () => {
    try {
      const data = await apiGet<VaultStats>('/api/documents/stats')
      setStats(data)
    } catch {
      // Stats card shows its own fallback message.
    }
  }, [])

  const loadDocuments = React.useCallback(async () => {
    setLoadingTable(true)
    const params = new URLSearchParams()
    if (activeFolderId) params.set('folderId', activeFolderId)
    if (debouncedQuery) params.set('q', debouncedQuery)
    if (category !== 'all') params.set('category', category)
    if (statusFilter !== 'all') params.set('status', statusFilter)
    try {
      const data = await apiGet<{ documents: DocumentMeta[] }>(
        `/api/documents?${params.toString()}`
      )
      setDocuments(data.documents)
    } catch (err) {
      toast({
        title: 'Could not load documents',
        description: err instanceof ApiError ? err.message : 'Reload the page to try again.',
        variant: 'destructive',
      })
    } finally {
      setLoadingTable(false)
    }
  }, [activeFolderId, debouncedQuery, category, statusFilter, toast])

  React.useEffect(() => {
    void loadMeta()
    void loadStats()
  }, [loadMeta, loadStats])

  React.useEffect(() => {
    void loadDocuments()
  }, [loadDocuments])

  function refreshAll() {
    void loadMeta()
    void loadStats()
    void loadDocuments()
  }

  function patchDocumentInList(updated: DocumentMeta) {
    setDocuments((prev) => prev.map((doc) => (doc.id === updated.id ? updated : doc)))
  }

  async function onArchive(doc: DocumentMeta) {
    try {
      const data = await apiPost<{ document: DocumentMeta }>(`/api/documents/${doc.id}/archive`)
      patchDocumentInList(data.document)
      toast({ title: 'Document archived', description: `${doc.name} no longer counts toward your plan limits.` })
      void loadStats()
    } catch (err) {
      toast({
        title: 'Could not archive',
        description: err instanceof ApiError ? err.message : 'Try again in a moment.',
        variant: 'destructive',
      })
    }
  }

  async function onRestore(doc: DocumentMeta) {
    try {
      const data = await apiPost<{ document: DocumentMeta }>(`/api/documents/${doc.id}/restore`)
      patchDocumentInList(data.document)
      toast({ title: 'Document restored', description: `${doc.name} is active again.` })
      void loadStats()
    } catch (err) {
      toast({
        title: 'Could not restore',
        description: err instanceof ApiError ? err.message : 'Try again in a moment.',
        variant: 'destructive',
      })
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return
    setDeleting(true)
    try {
      await apiDelete(`/api/documents/${pendingDelete.id}`)
      toast({ title: 'Document deleted', description: `${pendingDelete.name} and its versions were removed permanently.` })
      setPendingDelete(null)
      refreshAll()
    } catch (err) {
      toast({
        title: 'Could not delete',
        description: err instanceof ApiError ? err.message : 'Try again in a moment.',
        variant: 'destructive',
      })
    } finally {
      setDeleting(false)
    }
  }

  async function createFolder() {
    if (!newFolderName.trim()) return
    setCreatingFolder(true)
    try {
      await apiPost('/api/folders', {
        name: newFolderName.trim(),
        parentId: newFolderParent,
        matterId: newFolderMatter === 'none' ? null : newFolderMatter,
      })
      toast({ title: 'Folder created', description: newFolderName.trim() })
      setNewFolderOpen(false)
      setNewFolderName('')
      setNewFolderMatter('none')
      void loadMeta()
    } catch (err) {
      toast({
        title: 'Could not create folder',
        description: err instanceof ApiError ? err.message : 'Try again in a moment.',
        variant: 'destructive',
      })
    } finally {
      setCreatingFolder(false)
    }
  }

  async function confirmFolderDelete() {
    if (!deleteFolder) return
    try {
      await apiDelete(`/api/folders/${deleteFolder.id}`)
      toast({
        title: 'Folder deleted',
        description: 'Its documents moved to the root and its subfolders moved up one level.',
      })
      if (activeFolderId === deleteFolder.id) setActiveFolderId(null)
      setDeleteFolder(null)
      refreshAll()
    } catch (err) {
      toast({
        title: 'Could not delete folder',
        description: err instanceof ApiError ? err.message : 'Try again in a moment.',
        variant: 'destructive',
      })
    }
  }

  const isFiltered = Boolean(activeFolderId || debouncedQuery || category !== 'all' || statusFilter !== 'all')

  return (
    <>
      <PageHeader
        eyebrow="Kala Vault"
        title="Documents"
        description="Your files with SHA-256 fingerprints, version history and controlled sharing. Only you and participants of a linked matter can see them."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="rounded-full"
              onClick={() => {
                setNewFolderParent(activeFolderId)
                setNewFolderOpen(true)
              }}
            >
              <FolderPlus className="mr-1.5 h-4 w-4" aria-hidden="true" />
              New folder
            </Button>
            <Button className="rounded-full" onClick={() => setUploadOpen(true)}>
              <UploadCloud className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Upload
            </Button>
          </div>
        }
      />

      <StorageCard stats={stats} loading={loadingMeta} className="mt-6" />

      <div className="mt-6 grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="hidden lg:block" aria-label="Folder navigation">
          <FolderTree
            folders={folders}
            activeFolderId={activeFolderId}
            onSelect={setActiveFolderId}
            onNewFolder={(parentId) => {
              setNewFolderParent(parentId)
              setNewFolderOpen(true)
            }}
            onDeleteFolder={setDeleteFolder}
            disabled={loadingMeta}
          />
        </aside>

        <div className="min-w-0">
          {/* Mobile folder chips: keep folder switching reachable on small screens. */}
          {folders.length > 0 ? (
            <div className="scroll-slim -mx-1 flex gap-2 overflow-x-auto px-1 pb-2 lg:hidden" aria-label="Folder filters">
              <button
                type="button"
                onClick={() => setActiveFolderId(null)}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs kc-transition ${activeFolderId === null ? 'border-gold/40 bg-gold-tint text-gold-hover' : 'border-hairline bg-elevated text-ink-secondary'}`}
              >
                All
              </button>
              {folders.map((folder) => (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => setActiveFolderId(folder.id)}
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-xs kc-transition ${activeFolderId === folder.id ? 'border-gold/40 bg-gold-tint text-gold-hover' : 'border-hairline bg-elevated text-ink-secondary'}`}
                >
                  {folder.name}
                </button>
              ))}
            </div>
          ) : null}

          <div className="kc-card p-4 md:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative min-w-0 flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-tertiary"
                  aria-hidden="true"
                />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search documents"
                  aria-label="Search documents"
                  className="pl-9"
                />
              </div>
              <div className="flex items-center gap-2">
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="w-[150px]" aria-label="Filter by category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All categories</SelectItem>
                    {DOCUMENT_CATEGORIES.map((value) => (
                      <SelectItem key={value} value={value}>
                        {CATEGORY_LABELS[value]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[130px]" aria-label="Filter by status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All states</SelectItem>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="ARCHIVED">Archived</SelectItem>
                  </SelectContent>
                </Select>
                {isFiltered ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="rounded-full text-ink-tertiary"
                    onClick={() => {
                      setQuery('')
                      setCategory('all')
                      setStatusFilter('all')
                      setActiveFolderId(null)
                    }}
                  >
                    Clear
                  </Button>
                ) : null}
              </div>
            </div>

            <div className="mt-4 border-t border-hairline pt-2">
              <DocumentTable
                documents={documents}
                loading={loadingTable}
                isFiltered={isFiltered}
                onDetails={(doc) => {
                  setDetailsDoc(doc)
                  setDetailsOpen(true)
                }}
                onDownload={(doc) => {
                  window.location.href = `/api/documents/${doc.id}/download`
                }}
                onShare={(doc) => {
                  setShareDoc(doc)
                  setShareOpen(true)
                }}
                onArchive={onArchive}
                onRestore={onRestore}
                onDelete={setPendingDelete}
              />
            </div>
          </div>
        </div>
      </div>

      <UploadDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        folders={folders}
        matters={matters}
        defaultFolderId={activeFolderId}
        onUploaded={() => refreshAll()}
      />

      <DocumentDetailsDialog
        document={detailsDoc}
        userId={userId}
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        onDocumentChanged={(updated) => patchDocumentInList(updated)}
      />

      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Share {shareDoc?.name}</DialogTitle>
            <DialogDescription>
              Links work without a Kala Court account and stop on expiry, revocation or when the view budget is spent.
            </DialogDescription>
          </DialogHeader>
          {shareDoc ? (
            <ShareLinksPanel documentId={shareDoc.id} title={shareDoc.name} />
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={newFolderOpen} onOpenChange={setNewFolderOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>New folder</DialogTitle>
            <DialogDescription>
              {newFolderParent
                ? `Inside ${folders.find((f) => f.id === newFolderParent)?.name ?? 'the selected folder'}.`
                : 'At the root of your vault.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="folder-name">Folder name</Label>
              <Input
                id="folder-name"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Client agreements"
                maxLength={120}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="folder-matter">Matter (optional)</Label>
              <Select value={newFolderMatter} onValueChange={setNewFolderMatter}>
                <SelectTrigger id="folder-matter" aria-label="Folder matter">
                  <SelectValue placeholder="Not linked" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Not linked</SelectItem>
                  {matters.map((matter) => (
                    <SelectItem key={matter.id} value={matter.id}>
                      {matter.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setNewFolderOpen(false)}>
              Cancel
            </Button>
            <Button
              className="rounded-full"
              onClick={createFolder}
              disabled={!newFolderName.trim() || creatingFolder}
            >
              {creatingFolder ? 'Creating' : 'Create folder'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleteFolder)} onOpenChange={(open) => !open && setDeleteFolder(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete folder {deleteFolder?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              The folder itself is removed. Documents inside it move to the root of your vault, and
              its subfolders move up one level. Documents are not deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Keep folder</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-full bg-crimson text-white hover:bg-crimson/90"
              onClick={(e) => {
                e.preventDefault()
                void confirmFolderDelete()
              }}
            >
              Delete folder
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={Boolean(pendingDelete)} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {pendingDelete?.name} permanently?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the file, every stored version and any share links pointing at it.
              Evidence records that reference it keep their metadata and fingerprint but lose the
              downloadable file. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full" disabled={deleting}>
              Keep it
            </AlertDialogCancel>
            <AlertDialogAction
              className="rounded-full bg-crimson text-white hover:bg-crimson/90"
              onClick={(e) => {
                e.preventDefault()
                void confirmDelete()
              }}
              disabled={deleting}
            >
              {deleting ? 'Deleting' : 'Delete permanently'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
