'use client'

import * as React from 'react'
import { CloudUpload, FileUp, Loader2 } from 'lucide-react'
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
import { apiUpload, formatBytes, ApiError } from '@/lib/api-client'
import { MAX_UPLOAD_BYTES } from '@/lib/constants'
import { cn } from '@/lib/utils'
import {
  DOCUMENT_CATEGORIES,
  CATEGORY_LABELS,
  documentFileIcon,
  type FolderNode,
  type MatterOption,
  type DocumentMeta,
} from './vault-shared'

// Upload dialog: drag-and-drop zone with a live progress bar. Rejects files
// over 10 MB client-side so users get immediate feedback before the quota
// checks on the server.

export function UploadDialog({
  open,
  onOpenChange,
  folders,
  matters,
  defaultFolderId,
  onUploaded,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  folders: FolderNode[]
  matters: MatterOption[]
  defaultFolderId: string | null
  onUploaded: (document: DocumentMeta) => void
}) {
  const { toast } = useToast()
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [file, setFile] = React.useState<File | null>(null)
  const [dragActive, setDragActive] = React.useState(false)
  const [name, setName] = React.useState('')
  const [description, setDescription] = React.useState('')
  const [category, setCategory] = React.useState('DOCUMENT')
  const [matterId, setMatterId] = React.useState('none')
  const [folderId, setFolderId] = React.useState<string>(defaultFolderId ?? 'none')
  const [progress, setProgress] = React.useState<number | null>(null)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (open) {
      setFolderId(defaultFolderId ?? 'none')
    }
  }, [open, defaultFolderId])

  function reset() {
    setFile(null)
    setName('')
    setDescription('')
    setCategory('DOCUMENT')
    setMatterId('none')
    setFolderId(defaultFolderId ?? 'none')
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
    if (next) {
      setName(next.name.replace(/\.[^.]+$/, ''))
    }
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!file) {
      setError('Choose a file to upload first.')
      return
    }
    const form = new FormData()
    form.append('file', file)
    form.append('name', name.trim() || file.name)
    if (description.trim()) form.append('description', description.trim())
    form.append('category', category)
    if (matterId !== 'none') form.append('matterId', matterId)
    if (folderId !== 'none') form.append('folderId', folderId)

    setProgress(1)
    setError(null)
    try {
      const result = await apiUpload<{ document: DocumentMeta }>(
        '/api/documents',
        form,
        (percent) => setProgress(Math.max(1, percent))
      )
      setProgress(100)
      toast({
        title: 'File uploaded',
        description: `${result.document.name} is secured with a SHA-256 fingerprint.`,
      })
      onUploaded(result.document)
      reset()
      onOpenChange(false)
    } catch (err) {
      setProgress(null)
      const message = err instanceof ApiError ? err.message : 'Upload failed. Try again.'
      setError(message)
    }
  }

  const uploading = progress !== null

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!uploading) onOpenChange(next) }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Upload a document</DialogTitle>
          <DialogDescription>
            Files up to 10 MB. PDF, images, video, audio, Word and text files are supported.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4">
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
              'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-8 text-center kc-transition',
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
              <div className="flex items-center gap-2 text-sm text-ink">
                {React.createElement(documentFileIcon(file.type), {
                  className: 'h-4 w-4 text-gold',
                  'aria-hidden': true,
                })}
                <span className="max-w-[240px] truncate font-medium">{file.name}</span>
                <span className="tnum text-xs text-ink-tertiary">{formatBytes(file.size)}</span>
              </div>
            ) : (
              <>
                <p className="text-sm font-medium text-ink">Drop a file here, or click to browse</p>
                <p className="flex items-center gap-1.5 text-xs text-ink-tertiary">
                  <FileUp className="h-3 w-3" aria-hidden="true" />
                  PDF, PNG, JPG, WEBP, GIF, MP4, WEBM, MP3, WAV, M4A, DOC, DOCX, TXT, RTF
                </p>
              </>
            )}
            <input
              ref={inputRef}
              type="file"
              className="sr-only"
              onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
              disabled={uploading}
            />
          </div>

          {progress !== null ? (
            <div>
              <Progress value={progress} aria-label={`Upload progress ${progress} percent`} />
              <p className="tnum mt-1.5 text-xs text-ink-tertiary">
                {progress < 100 ? `Uploading, ${progress}%` : 'Processing'}
              </p>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="upload-name">Name</Label>
              <Input
                id="upload-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Sale agreement, March 2026"
                maxLength={200}
                disabled={uploading}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="upload-category">Category</Label>
              <Select value={category} onValueChange={setCategory} disabled={uploading}>
                <SelectTrigger id="upload-category" aria-label="Document category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DOCUMENT_CATEGORIES.map((value) => (
                    <SelectItem key={value} value={value}>
                      {CATEGORY_LABELS[value]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="upload-matter">Matter (optional)</Label>
              <Select value={matterId} onValueChange={setMatterId} disabled={uploading}>
                <SelectTrigger id="upload-matter" aria-label="Linked matter">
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
            <div className="space-y-1.5">
              <Label htmlFor="upload-folder">Folder (optional)</Label>
              <Select value={folderId} onValueChange={setFolderId} disabled={uploading}>
                <SelectTrigger id="upload-folder" aria-label="Folder">
                  <SelectValue placeholder="No folder" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No folder</SelectItem>
                  {folders.map((folder) => (
                    <SelectItem key={folder.id} value={folder.id}>
                      {folder.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="upload-description">Description (optional)</Label>
              <Input
                id="upload-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Signed by both parties"
                maxLength={2000}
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
            <Button type="submit" className="rounded-full" disabled={!file || uploading}>
              {uploading ? 'Uploading' : 'Upload'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
