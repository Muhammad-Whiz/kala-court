'use client'

import * as React from 'react'
import { CloudUpload, Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Progress } from '@/components/ui/progress'
import { useToast } from '@/hooks/use-toast'
import { apiPost, apiUpload, formatBytes, ApiError } from '@/lib/api-client'
import { MAX_UPLOAD_BYTES } from '@/lib/constants'
import { cn } from '@/lib/utils'
import {
  EVIDENCE_TYPES,
  EVIDENCE_TYPE_LABELS,
  type DocumentMeta,
  type EvidenceItem,
  type MatterOption,
} from './vault-shared'

// Evidence upload: a new file (stored with its fingerprint) or an existing
// owned document registered as evidence without moving the bytes.

type Mode = 'file' | 'register'

export function EvidenceUploadDialog({
  open,
  onOpenChange,
  matters,
  documents,
  onCreated,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  matters: MatterOption[]
  documents: DocumentMeta[]
  onCreated: (evidence: EvidenceItem) => void
}) {
  const { toast } = useToast()
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [mode, setMode] = React.useState<Mode>('file')
  const [file, setFile] = React.useState<File | null>(null)
  const [dragActive, setDragActive] = React.useState(false)
  const [documentId, setDocumentId] = React.useState('none')
  const [title, setTitle] = React.useState('')
  const [type, setType] = React.useState('DOCUMENT')
  const [description, setDescription] = React.useState('')
  const [source, setSource] = React.useState('')
  const [location, setLocation] = React.useState('')
  const [collectedAt, setCollectedAt] = React.useState('')
  const [matterId, setMatterId] = React.useState('none')
  const [progress, setProgress] = React.useState<number | null>(null)
  const [error, setError] = React.useState<string | null>(null)

  function reset() {
    setFile(null)
    setDocumentId('none')
    setTitle('')
    setType('DOCUMENT')
    setDescription('')
    setSource('')
    setLocation('')
    setCollectedAt('')
    setMatterId('none')
    setProgress(null)
    setError(null)
  }

  function pickFile(next: File | null) {
    setError(null)
    if (next && next.size > MAX_UPLOAD_BYTES) {
      setError(
        `This file is ${formatBytes(next.size)}. Files must be ${formatBytes(MAX_UPLOAD_BYTES)} or smaller.`
      )
      return
    }
    setFile(next)
    if (next && !title) {
      setTitle(next.name.replace(/\.[^.]+$/, ''))
    }
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)

    const collected = collectedAt ? new Date(collectedAt) : null
    if (collectedAt && (collected === null || Number.isNaN(collected.getTime()))) {
      setError('The collected date is not valid.')
      return
    }

    const shared = {
      title: title.trim(),
      type,
      description: description.trim() || undefined,
      source: source.trim() || undefined,
      location: location.trim() || undefined,
      collectedAt: collectedAt || undefined,
      matterId: matterId === 'none' ? undefined : matterId,
    }

    try {
      if (mode === 'file') {
        if (!file) {
          setError('Choose a file to upload first.')
          return
        }
        if (!shared.title) {
          setError('Give this evidence a title.')
          return
        }
        const form = new FormData()
        form.append('file', file)
        form.append('title', shared.title)
        form.append('type', shared.type)
        if (shared.description) form.append('description', shared.description)
        if (shared.source) form.append('source', shared.source)
        if (shared.location) form.append('location', shared.location)
        if (shared.collectedAt) form.append('collectedAt', shared.collectedAt)
        if (shared.matterId) form.append('matterId', shared.matterId)

        setProgress(1)
        const result = await apiUpload<{ evidence: EvidenceItem }>(
          '/api/evidence',
          form,
          (percent) => setProgress(Math.max(1, percent))
        )
        setProgress(100)
        toast({
          title: 'Evidence secured',
          description: `${result.evidence.title} entered the chain of custody with a SHA-256 fingerprint.`,
        })
        onCreated(result.evidence)
        reset()
        onOpenChange(false)
        return
      }

      if (documentId === 'none') {
        setError('Choose one of your documents to register.')
        return
      }
      const result = await apiPost<{ evidence: EvidenceItem }>('/api/evidence', {
        documentId,
        ...shared,
        title: shared.title || undefined,
      })
      toast({
        title: 'Evidence registered',
        description: `${result.evidence.title} now carries its own chain of custody.`,
      })
      onCreated(result.evidence)
      reset()
      onOpenChange(false)
    } catch (err) {
      setProgress(null)
      setError(err instanceof ApiError ? err.message : 'Could not save this evidence. Try again.')
    }
  }

  const uploading = progress !== null

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!uploading) onOpenChange(next) }}>
      <DialogContent className="max-h-[88vh] max-w-lg overflow-y-auto scroll-slim">
        <DialogHeader>
          <DialogTitle>Add evidence</DialogTitle>
          <DialogDescription>
            Evidence gets a SHA-256 fingerprint and a chain-of-custody record from the moment it
            is added.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Evidence source">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'file'}
            onClick={() => setMode('file')}
            className={cn(
              'rounded-xl border px-3 py-2.5 text-sm font-medium kc-transition',
              mode === 'file'
                ? 'border-gold/40 bg-gold-tint text-gold-hover'
                : 'border-hairline bg-elevated text-ink-secondary hover:border-hairline-strong'
            )}
          >
            Upload a file
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => setMode('register')}
            className={cn(
              'rounded-xl border px-3 py-2.5 text-sm font-medium kc-transition',
              mode === 'register'
                ? 'border-gold/40 bg-gold-tint text-gold-hover'
                : 'border-hairline bg-elevated text-ink-secondary hover:border-hairline-strong'
            )}
          >
            Register a document
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          {mode === 'file' ? (
            <div
              role="button"
              tabIndex={0}
              aria-label="Choose a file or drop it here"
              onClick={() => !uploading && inputRef.current?.click()}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !uploading) inputRef.current?.click()
              }}
              onDragOver={(e) => {
                e.preventDefault()
                setDragActive(true)
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragActive(false)
                if (!uploading) pickFile(e.dataTransfer.files?.[0] ?? null)
              }}
              className={cn(
                'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-7 text-center kc-transition',
                dragActive
                  ? 'border-gold bg-gold-tint'
                  : 'border-hairline-strong bg-canvas hover:border-gold/50'
              )}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-tint">
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-gold" aria-hidden="true" />
                ) : (
                  <CloudUpload className="h-4 w-4 text-gold" aria-hidden="true" />
                )}
              </div>
              {file ? (
                <p className="text-sm text-ink">
                  <span className="max-w-[240px] truncate font-medium">{file.name}</span>{' '}
                  <span className="tnum text-xs text-ink-tertiary">{formatBytes(file.size)}</span>
                </p>
              ) : (
                <p className="text-sm font-medium text-ink">Drop a file here, or click to browse</p>
              )}
              <input
                ref={inputRef}
                type="file"
                className="sr-only"
                onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
                disabled={uploading}
              />
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="evidence-document">Your document</Label>
              {documents.length === 0 ? (
                <p className="rounded-lg border border-hairline bg-surface px-3 py-2.5 text-xs text-ink-tertiary">
                  You have no documents yet. Upload one in the Documents workspace first, then
                  register it here as evidence.
                </p>
              ) : (
                <Select value={documentId} onValueChange={setDocumentId}>
                  <SelectTrigger id="evidence-document" aria-label="Document to register">
                    <SelectValue placeholder="Choose a document" />
                  </SelectTrigger>
                  <SelectContent>
                    {documents.map((doc) => (
                      <SelectItem key={doc.id} value={doc.id}>
                        {doc.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          )}

          {progress !== null ? (
            <div>
              <Progress value={progress} aria-label={`Upload progress ${progress} percent`} />
              <p className="tnum mt-1.5 text-xs text-ink-tertiary">
                {progress < 100 ? `Uploading, ${progress}%` : 'Processing'}
              </p>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="evidence-title">Title</Label>
              <Input
                id="evidence-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Site photograph, boundary wall"
                maxLength={200}
                disabled={uploading}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="evidence-type">Type</Label>
              <Select value={type} onValueChange={setType} disabled={uploading}>
                <SelectTrigger id="evidence-type" aria-label="Evidence type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EVIDENCE_TYPES.map((value) => (
                    <SelectItem key={value} value={value}>
                      {EVIDENCE_TYPE_LABELS[value]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="evidence-source">Source (optional)</Label>
              <Input
                id="evidence-source"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="Mobile phone of A. Khan"
                maxLength={200}
                disabled={uploading}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="evidence-location">Location (optional)</Label>
              <Input
                id="evidence-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Plot 24, DHA Phase 6, Lahore"
                maxLength={200}
                disabled={uploading}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="evidence-collected">Collected on (optional)</Label>
              <Input
                id="evidence-collected"
                type="date"
                value={collectedAt}
                onChange={(e) => setCollectedAt(e.target.value)}
                disabled={uploading}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="evidence-matter">Matter (optional)</Label>
              <Select value={matterId} onValueChange={setMatterId} disabled={uploading}>
                <SelectTrigger id="evidence-matter" aria-label="Linked matter">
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
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="evidence-description">Description (optional)</Label>
              <Textarea
                id="evidence-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                maxLength={2000}
                placeholder="What does this show, and why does it matter?"
                disabled={uploading}
              />
            </div>
          </div>

          {error ? (
            <p className="rounded-lg border border-crimson/30 bg-crimson-tint px-3 py-2 text-xs text-crimson" role="alert">
              {error}
            </p>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="rounded-full"
              onClick={() => onOpenChange(false)}
              disabled={uploading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="rounded-full"
              disabled={uploading || (mode === 'file' ? !file : documentId === 'none')}
            >
              {uploading ? 'Uploading' : 'Add evidence'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
