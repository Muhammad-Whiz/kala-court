'use client'

import * as React from 'react'
import {
  Archive,
  ArchiveRestore,
  Download,
  FileText,
  MoreHorizontal,
  Share2,
  Table2,
  Trash2,
} from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusBadge } from '@/components/kala/status-badge'
import { EmptyState } from '@/components/kala/empty-state'
import { cn } from '@/lib/utils'
import { formatDate, formatBytes } from '@/lib/api-client'
import {
  CATEGORY_LABELS,
  categoryChipClass,
  documentFileIcon,
  type DocumentMeta,
} from './vault-shared'

// Main file table: name, category chip, size, matter, updated and an actions
// dropdown. All destructive actions land back in the workspace for confirm.

export function DocumentTable({
  documents,
  loading,
  isFiltered,
  onDetails,
  onDownload,
  onShare,
  onArchive,
  onRestore,
  onDelete,
}: {
  documents: DocumentMeta[]
  loading: boolean
  isFiltered: boolean
  onDetails: (doc: DocumentMeta) => void
  onDownload: (doc: DocumentMeta) => void
  onShare: (doc: DocumentMeta) => void
  onArchive: (doc: DocumentMeta) => void
  onRestore: (doc: DocumentMeta) => void
  onDelete: (doc: DocumentMeta) => void
}) {
  if (loading && documents.length === 0) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-12 w-full" />
        ))}
      </div>
    )
  }

  if (documents.length === 0) {
    return (
      <EmptyState
        icon={isFiltered ? Table2 : FileText}
        title={isFiltered ? 'No documents match these filters' : 'No documents yet'}
        description={
          isFiltered
            ? 'Try a different search term, category or folder. Nothing is hidden by the filters: the vault simply has no match.'
            : 'Upload your first file to give it a SHA-256 fingerprint, versioning and share links. PDF, images, video, audio, Word and text files are supported.'
        }
      />
    )
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="min-w-[220px]">Name</TableHead>
            <TableHead className="hidden sm:table-cell">Category</TableHead>
            <TableHead className="hidden md:table-cell text-right">Size</TableHead>
            <TableHead className="hidden lg:table-cell">Matter</TableHead>
            <TableHead className="hidden md:table-cell">Updated</TableHead>
            <TableHead className="w-10" aria-label="Actions" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {documents.map((doc) => {
            const Icon = documentFileIcon(doc.mimeType)
            return (
              <TableRow key={doc.id} className="group">
                <TableCell className="max-w-[280px]">
                  <button
                    type="button"
                    onClick={() => onDetails(doc)}
                    className="flex min-w-0 items-center gap-3 text-left"
                    aria-label={`Open details for ${doc.name}`}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface kc-transition group-hover:bg-gold-tint">
                      <Icon className="h-4 w-4 text-ink-secondary kc-transition group-hover:text-gold" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-2">
                        <span className="max-w-[220px] truncate text-sm font-medium text-ink">
                          {doc.name}
                        </span>
                        {doc.status === 'ARCHIVED' ? <StatusBadge status="ARCHIVED" /> : null}
                      </span>
                      {doc.description ? (
                        <span className="block max-w-[240px] truncate text-xs text-ink-tertiary">
                          {doc.description}
                        </span>
                      ) : null}
                    </span>
                  </button>
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  <span
                    className={cn(
                      'inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
                      categoryChipClass(doc.category)
                    )}
                  >
                    {CATEGORY_LABELS[doc.category] ?? doc.category}
                  </span>
                </TableCell>
                <TableCell className="tnum hidden text-right text-sm text-ink-secondary md:table-cell">
                  {formatBytes(doc.sizeBytes)}
                </TableCell>
                <TableCell className="hidden max-w-[160px] truncate text-sm text-ink-secondary lg:table-cell">
                  {doc.matter ? doc.matter.title : 'Not linked'}
                </TableCell>
                <TableCell className="tnum hidden text-sm text-ink-secondary md:table-cell">
                  {formatDate(doc.updatedAt)}
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-transparent text-ink-tertiary kc-transition hover:border-hairline hover:bg-canvas hover:text-ink"
                        aria-label={`Actions for ${doc.name}`}
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuItem onClick={() => onDownload(doc)}>
                        <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                        Download
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onDetails(doc)}>
                        Details and versions
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onShare(doc)}>
                        <Share2 className="mr-2 h-4 w-4" aria-hidden="true" />
                        Share link
                      </DropdownMenuItem>
                      {doc.status === 'ACTIVE' ? (
                        <DropdownMenuItem onClick={() => onArchive(doc)}>
                          <Archive className="mr-2 h-4 w-4" aria-hidden="true" />
                          Archive
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem onClick={() => onRestore(doc)}>
                          <ArchiveRestore className="mr-2 h-4 w-4" aria-hidden="true" />
                          Restore
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => onDelete(doc)}
                        className="text-crimson focus:text-crimson"
                      >
                        <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
                        Delete permanently
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
