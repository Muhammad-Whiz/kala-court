// Shared server-side helpers for the Kala Vault API routes.
// Co-located module: this file is not a route handler.

import { createHash } from 'crypto'
import { db } from '@/lib/db'
import { MAX_UPLOAD_BYTES } from '@/lib/constants'
import type { Prisma } from '@prisma/client'

// ---------------------------------------------------------------------------
// Access control: documents and evidence are visible to their owner and to
// participants of the linked matter (clientId, lawyerId, MatterParticipant).
// ---------------------------------------------------------------------------

export function matterAccessFilter(userId: string): Prisma.MatterWhereInput {
  return {
    OR: [
      { clientId: userId },
      { lawyerId: userId },
      { participants: { some: { userId } } },
    ],
  }
}

export function documentAccessFilter(userId: string): Prisma.DocumentWhereInput {
  return {
    OR: [{ ownerId: userId }, { matter: matterAccessFilter(userId) }],
  }
}

export function evidenceAccessFilter(userId: string): Prisma.EvidenceWhereInput {
  return {
    OR: [{ ownerId: userId }, { matter: matterAccessFilter(userId) }],
  }
}

export async function isMatterParticipant(
  userId: string,
  matterId: string
): Promise<boolean> {
  const matter = await db.matter.findUnique({
    where: { id: matterId },
    select: { clientId: true, lawyerId: true },
  })
  if (!matter) return false
  if (matter.clientId === userId || matter.lawyerId === userId) return true
  const participant = await db.matterParticipant.findUnique({
    where: { matterId_userId: { matterId, userId } },
    select: { id: true },
  })
  return Boolean(participant)
}

export async function canAccessDocument(
  userId: string,
  documentId: string
): Promise<boolean> {
  const doc = await db.document.findUnique({
    where: { id: documentId },
    select: { id: true, ownerId: true, matterId: true },
  })
  if (!doc) return false
  if (doc.ownerId === userId) return true
  if (!doc.matterId) return false
  return isMatterParticipant(userId, doc.matterId)
}

export async function canAccessEvidence(
  userId: string,
  evidenceId: string
): Promise<boolean> {
  const item = await db.evidence.findUnique({
    where: { id: evidenceId },
    select: { id: true, ownerId: true, matterId: true },
  })
  if (!item) return false
  if (item.ownerId === userId) return true
  if (!item.matterId) return false
  return isMatterParticipant(userId, item.matterId)
}

// ---------------------------------------------------------------------------
// Metadata selects. The data column is never included in list or metadata
// responses; bytes are only served through download endpoints.
// ---------------------------------------------------------------------------

export const DOCUMENT_METADATA_SELECT = {
  id: true,
  ownerId: true,
  matterId: true,
  folderId: true,
  name: true,
  description: true,
  mimeType: true,
  category: true,
  sizeBytes: true,
  sha256: true,
  currentVersion: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  archivedAt: true,
  owner: { select: { id: true, name: true } },
  matter: { select: { id: true, title: true, reference: true } },
  folder: { select: { id: true, name: true } },
} satisfies Prisma.DocumentSelect

export const EVIDENCE_METADATA_SELECT = {
  id: true,
  ownerId: true,
  matterId: true,
  documentId: true,
  title: true,
  description: true,
  type: true,
  source: true,
  location: true,
  collectedAt: true,
  sha256: true,
  sizeBytes: true,
  mimeType: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  owner: { select: { id: true, name: true } },
  matter: { select: { id: true, title: true, reference: true } },
  document: { select: { id: true, name: true, mimeType: true, sizeBytes: true } },
} satisfies Prisma.EvidenceSelect

// ---------------------------------------------------------------------------
// Upload validation. Files are stored as Prisma Bytes in the database.
// ---------------------------------------------------------------------------

export interface UploadPayload {
  // ArrayBuffer-backed copy: safe to hand to Prisma Bytes and to the hasher.
  bytes: Uint8Array<ArrayBuffer>
  hash: string
  size: number
  mimeType: string
  name: string
}

export type UploadResult =
  | { ok: true; value: UploadPayload }
  | { ok: false; message: string; status: number; code: string }

const ALLOWED_MIME = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'audio/mpeg',
  'audio/wav',
  'audio/x-wav',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'application/rtf',
  'text/rtf',
])

const EXTENSION_MIME: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  m4a: 'audio/mp4',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  txt: 'text/plain',
  rtf: 'application/rtf',
}

export function sanitizeFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? 'file'
  const cleaned = base.replace(/[\u0000-\u001F\u007F]/g, '').trim()
  return cleaned.slice(0, 200) || 'file'
}

export function resolveUploadMime(
  fileName: string,
  declaredType: string
): string | null {
  const normalized = (declaredType || '').split(';')[0].trim().toLowerCase()
  if (ALLOWED_MIME.has(normalized)) return normalized
  const ext = fileName.toLowerCase().split('.').pop() ?? ''
  return EXTENSION_MIME[ext] ?? null
}

export function sha256Of(data: Uint8Array): string {
  return createHash('sha256').update(data).digest('hex')
}

export async function readUpload(
  file: FormDataEntryValue | null | undefined
): Promise<UploadResult> {
  if (!(file instanceof File)) {
    return { ok: false, message: 'A file is required', status: 400, code: 'BAD_REQUEST' }
  }
  if (file.size === 0) {
    return { ok: false, message: 'The selected file is empty', status: 400, code: 'BAD_REQUEST' }
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      message: `Files must be ${Math.floor(MAX_UPLOAD_BYTES / (1024 * 1024))} MB or smaller`,
      status: 413,
      code: 'PAYLOAD_TOO_LARGE',
    }
  }
  const name = sanitizeFileName(file.name)
  const mimeType = resolveUploadMime(name, file.type)
  if (!mimeType) {
    return {
      ok: false,
      message:
        'This file type is not supported. Allowed: PDF, PNG, JPG, WEBP, GIF, MP4, WEBM, MP3, WAV, M4A, DOC, DOCX, TXT, RTF.',
      status: 415,
      code: 'UNSUPPORTED_MEDIA_TYPE',
    }
  }
  const bytes = new Uint8Array(await file.arrayBuffer())
  return {
    ok: true,
    value: { bytes, hash: sha256Of(bytes), size: bytes.byteLength, mimeType, name },
  }
}

export function contentDisposition(name: string): string {
  const ascii = name.replace(/[^\u0020-\u007E]/g, '_').replace(/["\\]/g, '_')
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`
}
