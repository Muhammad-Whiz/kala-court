'use client'

import * as React from 'react'
import {
  FileUp,
  Fingerprint,
  Loader2,
  ShieldCheck,
  ShieldX,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import { StatusBadge } from '@/components/kala/status-badge'
import { useToast } from '@/hooks/use-toast'
import {
  apiGet,
  apiPatch,
  apiPost,
  apiUpload,
  formatDate,
  formatDateTime,
  formatBytes,
  ApiError,
} from '@/lib/api-client'
import { cn } from '@/lib/utils'
import { MAX_UPLOAD_BYTES } from '@/lib/constants'
import { CopyButton } from './copy-value'
import { ShareLinksPanel } from './share-links-panel'
import {
  CATEGORY_LABELS,
  categoryChipClass,
  documentFileIcon,
  shortHash,
  type DocumentMeta,
  type DocumentVersionMeta,
} from './vault-shared'

// Full document details: metadata, editable description, version history with
// upload of a new version, a live integrity check and share links.

interface VerifyResult {
  intact: boolean
  expected: string
  actual: string
}

export function DocumentDetailsDialog({
  document: initialDocument,
  userId,
  open,
  onOpenChange,
  onDocumentChanged,
}: {
  document: DocumentMeta | null
  userId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onDocumentChanged: (document: DocumentMeta) => void
}) {
  const { toast } = useToast()
  const [versions, setVersions] = React.useState<DocumentVersionMeta[]>([])
  const [integrity, setIntegrity] = React.useState<boolean | null>(null)
  const [verifying, setVerifying] = React.useState(false)
  const [verifyResult, setVerifyResult] = React.useState<VerifyResult | null>(null)
  const [description, setDescription] = React.useState('')
  const [savingDescription, setSavingDescription] = React.useState(false)
  const [newVersionFile, setNewVersionFile] = React.useState<File | null>(null)
  const [versionNote, setVersionNote] = React.useState('')
  const [uploadingVersion, setUploadingVersion] = React.useState(false)

  React.useEffect(() => {
    if (!open || !initialDocument) return
    setDescription(initialDocument.description ?? '')
    setIntegrity(null)
    setVerifyResult(null)
    setNewVersionFile(null)
    setVersionNote('')
    void loadDetail(initialDocument.id)
  }, [open, initialDocument?.id])

  async function loadDetail(id: string) {
    try {
      const data = await apiGet<{ document: DocumentMeta & { integrity?: { intact: boolean } }; versions: DocumentVersionMeta[] }>(
        `/api/documents/${id}`
      )
      setVersions(data.versions)
      setIntegrity(data.document.integrity ? data.document.integrity.intact : null)
      onDocumentChanged(data.document)
    } catch {
      setVersions([])
    }
  }

  if (!initialDocument) return null
  const doc = initialDocument
  const Icon = documentFileIcon(doc.mimeType)
  const isOwner = doc.ownerId === userId

  async function saveDescription() {
    setSavingDescription(true)
    try {
      const data = await apiPatch<{ document: DocumentMeta }>(`/api/documents/${doc.id}`, {
        description: description.trim() || null,
      })
      onDocumentChanged(data.document)
      toast({ title: 'Description saved' })
    } catch (err) {
      toast({
        title: 'Could not save',
        description: err instanceof ApiError ? err.message : 'Try again in a moment.',
        variant: 'destructive',
      })
    } finally {
      setSavingDescription(false)
    }
  }

  async function verifyIntegrity() {
    setVerifying(true)
    setVerifyResult(null)
    try {
      const result = await apiPost<VerifyResult>(`/api/documents/${doc.id}/verify`)
      setVerifyResult(result)
      setIntegrity(result.intact)
    } catch (err) {
      toast({
        title: 'Verification failed to run',
        description: err instanceof ApiError ? err.message : 'Try again in a moment.',
        variant: 'destructive',
      })
    } finally {
      setVerifying(false)
    }
  }

  async function uploadNewVersion() {
    if (!newVersionFile) return
    if (newVersionFile.size > MAX_UPLOAD_BYTES) {
      toast({
        title: 'File too large',
        description: `Files must be ${formatBytes(MAX_UPLOAD_BYTES)} or smaller.`,
        variant: 'destructive',
      })
      return
    }
    setUploadingVersion(true)
    try {
      const form = new FormData()
      form.append('file', newVersionFile)
      if (versionNote.trim()) form.append('note', versionNote.trim())
      await apiUpload(`/api/documents/${doc.id}/versions`, form)
      toast({
        title: 'New version stored',
        description: 'The fingerprint was updated to match the new bytes.',
      })
      setNewVersionFile(null)
      setVersionNote('')
      await loadDetail(doc.id)
    } catch (err) {
      toast({
        title: 'Version upload failed',
        description: err instanceof ApiError ? err.message : 'Try again in a moment.',
        variant: 'destructive',
      })
    } finally {
      setUploadingVersion(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto scroll-slim">
        <DialogHeader>
          <div className="flex items-start gap-3 pr-6">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-tint">
              <Icon className="h-5 w-5 text-gold" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <DialogTitle className="break-words text-left">{doc.name}</DialogTitle>
              <DialogDescription className="mt-1 flex flex-wrap items-center gap-1.5">
                <span className={cn('inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide', categoryChipClass(doc.category))}>
                  {CATEGORY_LABELS[doc.category] ?? doc.category}
                </span>
                <StatusBadge status={doc.status} />
                <span className="tnum">{formatBytes(doc.sizeBytes)}</span>
                <span className="tnum">v{doc.currentVersion}</span>
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-5">
          <section aria-label="Document metadata" className="grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
            <MetaRow label="SHA-256 fingerprint">
              <span className="flex items-center gap-2">
                <code className="font-mono text-xs text-ink">{shortHash(doc.sha256, 14)}</code>
                <CopyButton value={doc.sha256} label="Copy full fingerprint" />
              </span>
            </MetaRow>
            <MetaRow label="File type">
              <code className="font-mono text-xs text-ink">{doc.mimeType}</code>
            </MetaRow>
            <MetaRow label="Matter">
              {doc.matter ? `${doc.matter.title} (${doc.matter.reference})` : 'Not linked'}
            </MetaRow>
            <MetaRow label="Folder">{doc.folder ? doc.folder.name : 'No folder'}</MetaRow>
            <MetaRow label="Uploaded">
              <span className="tnum">{formatDateTime(doc.createdAt)}</span>
            </MetaRow>
            <MetaRow label="Last updated">
              <span className="tnum">{formatDateTime(doc.updatedAt)}</span>
            </MetaRow>
            {doc.archivedAt ? (
              <MetaRow label="Archived">
                <span className="tnum">{formatDate(doc.archivedAt)}</span>
              </MetaRow>
            ) : null}
          </section>

          {isOwner ? (
            <section aria-label="Description" className="space-y-2">
              <Label htmlFor="doc-description">Description</Label>
              <Textarea
                id="doc-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                maxLength={2000}
                placeholder="What is this document for?"
              />
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  onClick={saveDescription}
                  disabled={savingDescription || description === (doc.description ?? '')}
                >
                  {savingDescription ? 'Saving' : 'Save description'}
                </Button>
              </div>
            </section>
          ) : null}

          <Separator />

          <section aria-label="Integrity check" className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base text-ink">Integrity check</h3>
                <p className="text-xs text-ink-secondary">
                  Recomputes the SHA-256 of the stored bytes and compares it with the recorded fingerprint.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={verifyIntegrity}
                disabled={verifying}
              >
                {verifying ? (
                  <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Fingerprint className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                )}
                Verify now
              </Button>
            </div>
            {verifyResult ? (
              <div
                role="status"
                className={cn(
                  'space-y-2 rounded-xl border p-3.5',
                  verifyResult.intact
                    ? 'border-verified/25 bg-verified-tint'
                    : 'border-crimson/30 bg-crimson-tint'
                )}
              >
                <div className="flex items-center gap-2 text-sm font-medium">
                  {verifyResult.intact ? (
                    <>
                      <ShieldCheck className="h-4 w-4 text-verified" aria-hidden="true" />
                      <span className="text-verified">Intact: the stored copy matches its recorded fingerprint.</span>
                    </>
                  ) : (
                    <>
                      <ShieldX className="h-4 w-4 text-crimson" aria-hidden="true" />
                      <span className="text-crimson">Mismatch: the stored copy does not match the recorded fingerprint.</span>
                    </>
                  )}
                </div>
                <div className="grid gap-1 text-[11px]">
                  <p className="text-ink-secondary">
                    Expected: <code className="break-all font-mono text-ink">{verifyResult.expected}</code>
                  </p>
                  <p className="text-ink-secondary">
                    Actual: <code className="break-all font-mono text-ink">{verifyResult.actual}</code>
                  </p>
                </div>
              </div>
            ) : integrity !== null && !verifyResult ? (
              <p className={cn('text-xs', integrity ? 'text-verified' : 'text-crimson')}>
                Last check: {integrity ? 'intact.' : 'mismatch detected.'}
              </p>
            ) : null}
          </section>

          <Separator />

          <section aria-label="Version history" className="space-y-3">
            <h3 className="font-display text-base text-ink">Version history</h3>
            {versions.length === 0 ? (
              <p className="text-xs text-ink-tertiary">Loading versions...</p>
            ) : (
              <ul className="max-h-56 space-y-1.5 overflow-y-auto scroll-slim pr-1">
                {versions.map((version) => (
                  <li
                    key={version.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-hairline bg-canvas px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="tnum text-sm font-medium text-ink">
                        Version {version.version}
                        {version.version === doc.currentVersion ? (
                          <span className="ml-2 rounded-full bg-gold-tint px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gold-hover">
                            current
                          </span>
                        ) : null}
                      </p>
                      <p className="tnum truncate text-[11px] text-ink-tertiary">
                        {formatDateTime(version.createdAt)}
                        {version.uploadedBy ? ` by ${version.uploadedBy.name}` : ''}
                        {version.note ? `: ${version.note}` : ''}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="tnum text-xs text-ink-secondary">{formatBytes(version.sizeBytes)}</span>
                      <code className="hidden font-mono text-[10px] text-ink-tertiary md:inline">
                        {version.sha256.slice(0, 10)}
                      </code>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="rounded-xl border border-dashed border-hairline-strong bg-canvas p-3.5">
              <div className="flex items-center gap-2">
                <FileUp className="h-4 w-4 text-gold" aria-hidden="true" />
                <p className="text-sm font-medium text-ink">Upload a new version</p>
              </div>
              <p className="mt-1 text-xs text-ink-secondary">
                Replaces the current bytes and records the previous version here. The fingerprint updates to the new file.
              </p>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-[1fr_auto] sm:items-end">
                <div className="space-y-1.5">
                  <Label htmlFor="version-note">Version note (optional)</Label>
                  <Input
                    id="version-note"
                    value={versionNote}
                    onChange={(e) => setVersionNote(e.target.value)}
                    placeholder="Revised clause 4"
                    maxLength={500}
                    disabled={uploadingVersion}
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-full"
                  onClick={() => document.getElementById('version-file-input')?.click()}
                  disabled={uploadingVersion}
                >
                  {newVersionFile ? 'Choose again' : 'Choose file'}
                </Button>
              </div>
              {newVersionFile ? (
                <p className="tnum mt-2 text-xs text-ink-secondary">
                  Selected: {newVersionFile.name} ({formatBytes(newVersionFile.size)})
                </p>
              ) : null}
              <input
                id="version-file-input"
                type="file"
                className="sr-only"
                onChange={(e) => setNewVersionFile(e.target.files?.[0] ?? null)}
                disabled={uploadingVersion}
              />
              <Button
                type="button"
                className="mt-3 w-full rounded-full sm:w-auto"
                onClick={uploadNewVersion}
                disabled={!newVersionFile || uploadingVersion}
              >
                {uploadingVersion ? 'Uploading' : 'Upload version'}
              </Button>
            </div>
          </section>

          <Separator />

          <section aria-label="Share links" className="space-y-3">
            <h3 className="font-display text-base text-ink">Share links</h3>
            <ShareLinksPanel documentId={doc.id} title={doc.name} />
          </section>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function MetaRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-tertiary">{label}</p>
      <p className="mt-0.5 text-sm text-ink">{children}</p>
    </div>
  )
}
