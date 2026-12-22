// Shared client-side types and helpers for the Kala Vault module.

import {
  FileText,
  FileImage,
  FileVideo,
  FileAudio,
  File as FileIcon,
  Camera,
  Video,
  AudioLines,
  Package,
  type LucideIcon,
} from 'lucide-react'

// ---------------------------------------------------------------------------
// Types mirroring the API JSON shapes (dates arrive as ISO strings).
// ---------------------------------------------------------------------------

export interface MatterOption {
  id: string
  title: string
  reference: string
  status?: string
}

export interface DocumentMeta {
  id: string
  ownerId: string
  matterId: string | null
  folderId: string | null
  name: string
  description: string | null
  mimeType: string
  category: string
  sizeBytes: number
  sha256: string
  currentVersion: number
  status: string
  createdAt: string
  updatedAt: string
  archivedAt: string | null
  owner?: { id: string; name: string }
  matter?: { id: string; title: string; reference: string } | null
  folder?: { id: string; name: string } | null
}

export interface DocumentVersionMeta {
  id: string
  version: number
  sizeBytes: number
  sha256: string
  note: string | null
  createdAt: string
  uploadedBy?: { id: string; name: string } | null
}

export interface FolderNode {
  id: string
  name: string
  parentId: string | null
  matterId: string | null
  documentCount: number
  createdAt: string
  updatedAt: string
  matter?: MatterOption | null
}

export interface EvidenceItem {
  id: string
  ownerId: string
  matterId: string | null
  documentId: string | null
  title: string
  description: string | null
  type: string
  source: string | null
  location: string | null
  collectedAt: string | null
  sha256: string
  sizeBytes: number
  mimeType: string | null
  status: string
  createdAt: string
  updatedAt: string
  owner?: { id: string; name: string }
  matter?: { id: string; title: string; reference: string } | null
  document?: { id: string; name: string; mimeType?: string; sizeBytes?: number } | null
  eventCount?: number
}

export interface EvidenceEventItem {
  id: string
  action: string
  actorId: string | null
  details: string | null
  occurredAt: string
  actor?: { id: string; name: string } | null
}

export interface ShareLinkItem {
  id: string
  token: string
  documentId: string | null
  evidenceId: string | null
  expiresAt: string
  maxViews: number
  viewCount: number
  revokedAt: string | null
  createdAt: string
  status: string
  document?: { id: string; name: string; mimeType: string; sizeBytes: number } | null
  evidence?: {
    id: string
    title: string
    type: string
    mimeType: string | null
    sizeBytes: number
  } | null
}

export interface VaultStats {
  count: number
  totalBytes: number
  byCategory: { category: string; count: number; totalBytes: number }[]
  planLimitStorageMb: number
  planName: string
  planKey: string
}

// ---------------------------------------------------------------------------
// Vocabulary
// ---------------------------------------------------------------------------

export const DOCUMENT_CATEGORIES = [
  'DOCUMENT',
  'CONTRACT',
  'COURT_FILING',
  'EVIDENCE',
  'NOTE',
  'OTHER',
] as const

export const CATEGORY_LABELS: Record<string, string> = {
  DOCUMENT: 'Document',
  CONTRACT: 'Contract',
  COURT_FILING: 'Court filing',
  EVIDENCE: 'Evidence',
  NOTE: 'Note',
  OTHER: 'Other',
}

export const EVIDENCE_TYPES = ['PHOTO', 'VIDEO', 'AUDIO', 'DOCUMENT', 'OTHER'] as const

export const EVIDENCE_TYPE_LABELS: Record<string, string> = {
  PHOTO: 'Photo',
  VIDEO: 'Video',
  AUDIO: 'Audio',
  DOCUMENT: 'Document',
  OTHER: 'Other',
}

export const EVIDENCE_TYPE_ICONS: Record<string, LucideIcon> = {
  PHOTO: Camera,
  VIDEO: Video,
  AUDIO: AudioLines,
  DOCUMENT: FileText,
  OTHER: Package,
}

export function documentFileIcon(mimeType: string): LucideIcon {
  if (mimeType.startsWith('image/')) return FileImage
  if (mimeType.startsWith('video/')) return FileVideo
  if (mimeType.startsWith('audio/')) return FileAudio
  if (mimeType === 'application/pdf' || mimeType.startsWith('text/')) return FileText
  return FileIcon
}

// The factual wording for hashing claims. Use it verbatim; it states exactly
// what SHA-256 fingerprinting proves and nothing more.
export const HASH_DISCLAIMER =
  'Hashing proves a file has not changed since it was uploaded to Kala Court. It does not prove the authenticity of the underlying content.'

// ---------------------------------------------------------------------------
// Small formatting helpers
// ---------------------------------------------------------------------------

export function shortHash(hash: string | null | undefined, size = 10): string {
  if (!hash) return 'not available'
  if (hash.length <= size) return hash
  return `${hash.slice(0, size)}...${hash.slice(-4)}`
}

export function categoryChipClass(category: string): string {
  switch (category) {
    case 'CONTRACT':
      return 'bg-gold-tint text-gold-hover border-gold/30'
    case 'COURT_FILING':
      return 'bg-pending-tint text-pending border-pending/25'
    case 'EVIDENCE':
      return 'bg-verified-tint text-verified border-verified/25'
    default:
      return 'bg-surface text-ink-secondary border-hairline'
  }
}

export function shareStatusTone(status: string): string {
  switch (status) {
    case 'ACTIVE':
      return 'bg-verified-tint text-verified border-verified/25'
    case 'REVOKED':
      return 'bg-crimson-tint text-crimson border-crimson/25'
    default:
      return 'bg-surface text-ink-tertiary border-hairline'
  }
}

export function shareUrl(token: string): string {
  if (typeof window === 'undefined') return `/api/share/${token}`
  return `${window.location.origin}/api/share/${token}`
}
