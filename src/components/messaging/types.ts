// Shared client-side types and small formatting helpers for messaging.

export interface ConversationSummary {
  id: string
  title: string
  type: string
  matterId: string | null
  matterReference: string | null
  participants: { id: string; name: string; role: string }[]
  counterpartyName: string
  lastMessage: { body: string; createdAt: string; mine: boolean } | null
  lastMessageAt: string
  unreadCount: number
}

export interface MessageAttachment {
  id: string
  name: string
  mimeType: string
  sizeBytes: number
}

export interface ThreadMessage {
  id: string
  body: string
  createdAt: string
  senderId: string
  senderName: string
  mine: boolean
  attachment: MessageAttachment | null
}

export interface ThreadParticipant {
  id: string
  name: string
  role: string
  lastReadAt: string
}

export interface ThreadPayload {
  conversation: {
    id: string
    type: string
    matterId: string | null
    matterReference: string | null
    participants: ThreadParticipant[]
  }
  messages: ThreadMessage[]
  myLastReadAt: string
}

export interface StreamPayload {
  messages: ThreadMessage[]
  unreadCount: number
  myLastReadAt: string | null
  serverTime: string
}

export interface Contact {
  id: string
  name: string
  role: string
}

export function roleLabel(role: string): string {
  switch (role) {
    case 'CLIENT':
      return 'Client'
    case 'LAWYER':
      return 'Lawyer'
    case 'FIRM_ADMIN':
      return 'Firm admin'
    case 'INSTITUTION':
      return 'Institution'
    case 'ADMIN':
      return 'Administrator'
    default:
      return role
  }
}

/** Compact relative time for list rows: 4m, 3h, 2d, then a short date. */
export function relativeTime(iso: string): string {
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return ''
  const diffMs = Date.now() - then
  const minutes = Math.floor(diffMs / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d`
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

/** Day separator label: Today, Yesterday, or a short date. */
export function formatDayLabel(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const now = new Date()
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (date.toDateString() === now.toDateString()) return 'Today'
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Clock time for a message bubble, e.g. 14:32. */
export function formatClock(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

export function initialsOf(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()
}
