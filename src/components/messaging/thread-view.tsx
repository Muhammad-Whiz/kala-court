'use client'

// Active conversation thread: header with counterparty and matter link, message
// list with day separators and read state, composer with document attachment,
// and a 4 second poll for new messages.

import * as React from 'react'
import Link from 'next/link'
import { apiGet, apiPost, formatBytes } from '@/lib/api-client'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { AttachmentPicker, type PickedDocument } from './attachment-picker'
import { cn } from '@/lib/utils'
import {
  ArrowLeft,
  Download,
  FileText,
  Loader2,
  MessageSquare,
  Send,
  ShieldCheck,
} from 'lucide-react'
import {
  formatClock,
  formatDayLabel,
  initialsOf,
  roleLabel,
  type StreamPayload,
  type ThreadMessage,
  type ThreadPayload,
} from './types'

const POLL_INTERVAL_MS = 4000

export function ThreadView({
  conversationId,
  currentUserId,
  onBack,
  onChanged,
}: {
  conversationId: string
  currentUserId: string
  onBack: () => void
  onChanged: () => void
}) {
  const { toast } = useToast()
  const [thread, setThread] = React.useState<ThreadPayload | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [draft, setDraft] = React.useState('')
  const [attachment, setAttachment] = React.useState<PickedDocument | null>(null)
  const [sending, setSending] = React.useState(false)

  const lastTimestampRef = React.useRef<string | null>(null)
  const activeRef = React.useRef(conversationId)
  const bottomRef = React.useRef<HTMLDivElement | null>(null)

  const loadThread = React.useCallback(async () => {
    try {
      const data = await apiGet<ThreadPayload>(`/api/conversations/${conversationId}`)
      if (activeRef.current !== conversationId) return
      setThread(data)
      setError(null)
      lastTimestampRef.current = data.messages.length
        ? data.messages[data.messages.length - 1].createdAt
        : null
      // Opening the thread marks it as read.
      await apiPost(`/api/conversations/${conversationId}/read`).catch(() => null)
      onChanged()
    } catch (err) {
      if (activeRef.current !== conversationId) return
      setError(err instanceof Error ? err.message : 'Could not load this conversation.')
    } finally {
      if (activeRef.current === conversationId) setLoading(false)
    }
  }, [conversationId, onChanged])

  React.useEffect(() => {
    activeRef.current = conversationId
    setThread(null)
    setLoading(true)
    setError(null)
    setDraft('')
    setAttachment(null)
    loadThread()
  }, [conversationId, loadThread])

  // Poll for new messages every 4 seconds.
  React.useEffect(() => {
    const interval = setInterval(async () => {
      if (document.hidden) return
      if (activeRef.current !== conversationId) return
      try {
        const after = lastTimestampRef.current
        const query = after ? `?after=${encodeURIComponent(after)}` : ''
        const data = await apiGet<StreamPayload>(
          `/api/conversations/${conversationId}/stream${query}`
        )
        if (activeRef.current !== conversationId) return
        if (data.messages.length > 0) {
          setThread((prev) => {
            if (!prev) return prev
            const existingIds = new Set(prev.messages.map((m) => m.id))
            const fresh = data.messages.filter((m) => !existingIds.has(m.id))
            if (fresh.length === 0) return prev
            return { ...prev, messages: [...prev.messages, ...fresh] }
          })
          lastTimestampRef.current = data.messages[data.messages.length - 1].createdAt
          // The thread is open, so incoming messages count as read.
          await apiPost(`/api/conversations/${conversationId}/read`).catch(() => null)
          onChanged()
        }
      } catch {
        // Transient poll failures stay silent; the next tick retries.
      }
    }, POLL_INTERVAL_MS)
    return () => clearInterval(interval)
  }, [conversationId, onChanged])

  // Refresh read receipts (counterparty lastReadAt) periodically.
  React.useEffect(() => {
    const interval = setInterval(() => {
      if (document.hidden) return
      if (activeRef.current !== conversationId) return
      loadThread()
    }, 30000)
    return () => clearInterval(interval)
  }, [conversationId, loadThread])

  const messages = thread?.messages ?? []
  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages.length, conversationId])

  // Counterparty is the participant who is not me. The API guarantees
  // client-lawyer pairs, so exactly one other participant exists.
  const other =
    thread?.conversation.participants.find((p) => p.id !== currentUserId) ?? null

  function computeSeen(): boolean {
    if (!thread) return false
    const myMessages = thread.messages.filter((m) => m.mine)
    if (myMessages.length === 0 || !other) return false
    const lastMine = myMessages[myMessages.length - 1]
    return new Date(other.lastReadAt).getTime() >= new Date(lastMine.createdAt).getTime()
  }

  async function send() {
    if (!thread) return
    const text = draft.trim()
    if (!text && !attachment) return
    setSending(true)
    try {
      const data = await apiPost<{ message: ThreadMessage }>(
        `/api/conversations/${conversationId}/messages`,
        {
          body: text || '(Attachment)',
          attachmentId: attachment?.id ?? undefined,
        }
      )
      setThread((prev) => {
        if (!prev) return prev
        if (prev.messages.some((m) => m.id === data.message.id)) return prev
        return { ...prev, messages: [...prev.messages, data.message] }
      })
      lastTimestampRef.current = data.message.createdAt
      setDraft('')
      setAttachment(null)
      onChanged()
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Message not sent',
        description:
          err instanceof Error ? err.message : 'Something went wrong. Please try again.',
      })
    } finally {
      setSending(false)
    }
  }

  if (loading) {
    return (
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-3 border-b border-hairline p-4">
          <Skeleton className="h-9 w-9 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
        <div className="flex-1 space-y-4 p-4">
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="ml-auto h-12 w-1/2" />
          <Skeleton className="h-12 w-3/5" />
          <Skeleton className="ml-auto h-16 w-2/3" />
        </div>
        <div className="border-t border-hairline p-4">
          <Skeleton className="h-11 w-full rounded-full" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
        <MessageSquare className="h-8 w-8 text-ink-tertiary" aria-hidden="true" />
        <p className="max-w-[40ch] text-sm text-crimson">{error}</p>
        <Button variant="outline" size="sm" className="rounded-full" onClick={() => loadThread()}>
          Try again
        </Button>
      </div>
    )
  }

  if (!thread) return null

  const seen = computeSeen()
  const matterRef = thread.conversation.matterReference

  // Group messages with day separators.
  const rows: React.ReactNode[] = []
  let lastDay: string | null = null
  for (const message of messages) {
    const day = new Date(message.createdAt).toDateString()
    if (day !== lastDay) {
      rows.push(
        <div key={`day-${day}`} className="my-3 flex items-center gap-3" aria-hidden="true">
          <span className="h-px flex-1 bg-hairline" />
          <span className="text-[11px] font-medium uppercase tracking-wide text-ink-tertiary">
            {formatDayLabel(message.createdAt)}
          </span>
          <span className="h-px flex-1 bg-hairline" />
        </div>
      )
      lastDay = day
    }
    rows.push(<MessageBubble key={message.id} message={message} />)
  }
  const lastMineId = [...messages].reverse().find((m) => m.mine)?.id ?? null

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Thread header */}
      <header className="flex items-center gap-3 border-b border-hairline px-3 py-3 md:px-4">
        <Button
          variant="outline"
          size="icon"
          className="rounded-full md:hidden"
          onClick={onBack}
          aria-label="Back to conversations"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-dark-canvas text-[11px] font-semibold text-gold-bright">
          {other ? initialsOf(other.name) : '?'}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink">
            {other?.name ?? 'Conversation'}
          </p>
          <p className="flex items-center gap-1.5 text-xs text-ink-tertiary">
            {other ? roleLabel(other.role) : 'Participant'}
            {matterRef && thread.conversation.matterId ? (
              <>
                <span aria-hidden="true">·</span>
                <Link
                  href={`/dashboard/matters/${thread.conversation.matterId}`}
                  className="tnum font-medium text-gold kc-transition hover:text-gold-hover"
                >
                  {matterRef}
                </Link>
              </>
            ) : null}
          </p>
        </div>
        <span className="hidden items-center gap-1.5 rounded-full border border-hairline bg-elevated px-2.5 py-1 text-[11px] font-medium text-ink-secondary sm:inline-flex">
          <ShieldCheck className="h-3.5 w-3.5 text-verified" aria-hidden="true" />
          Confidential
        </span>
      </header>

      {/* Messages */}
      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-1 px-3 py-4 md:px-4">
          {messages.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 py-16 text-center">
              <MessageSquare className="h-8 w-8 text-ink-tertiary" aria-hidden="true" />
              <p className="text-sm font-medium text-ink">No messages yet</p>
              <p className="max-w-[40ch] text-sm text-ink-secondary">
                Send the first message below. Everything here stays between you
                and {other?.name ?? 'your counterparty'}.
              </p>
            </div>
          ) : (
            rows
          )}
          {seen && lastMineId ? (
            <p className="mt-1 self-end text-[11px] text-ink-tertiary">Seen</p>
          ) : null}
          <div ref={bottomRef} />
        </div>
      </ScrollArea>

      {/* Composer */}
      <form
        className="border-t border-hairline p-3 md:p-4"
        onSubmit={(event) => {
          event.preventDefault()
          send()
        }}
      >
        <div className="flex items-end gap-2">
          <AttachmentPicker
            selected={attachment}
            onPick={setAttachment}
            onClear={() => setAttachment(null)}
            disabled={sending}
          />
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                send()
              }
            }}
            rows={1}
            placeholder="Write a confidential message..."
            aria-label="Message"
            className="scroll-slim max-h-40 min-h-11 flex-1 resize-none rounded-2xl border border-hairline bg-elevated px-4 py-2.5 text-sm text-ink placeholder:text-ink-tertiary focus:border-hairline-strong focus:outline-none focus:ring-2 focus:ring-gold/25"
          />
          <Button
            type="submit"
            size="icon"
            className="rounded-full"
            disabled={sending || (!draft.trim() && !attachment)}
            aria-label="Send message"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
        <p className="mt-2 text-[11px] text-ink-tertiary">
          Enter to send, Shift and Enter for a new line. Messages are confidential
          to this conversation.
        </p>
      </form>
    </div>
  )
}

function MessageBubble({ message }: { message: ThreadMessage }) {
  const mine = message.mine
  return (
    <div className={cn('flex w-full', mine ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm md:max-w-[70%]',
          mine
            ? 'rounded-br-md border border-gold/25 bg-gold-tint text-ink'
            : 'rounded-bl-md border border-hairline bg-surface text-ink'
        )}
      >
        <p className="whitespace-pre-wrap break-words leading-relaxed">{message.body}</p>
        {message.attachment ? (
          <a
            href={`/api/documents/${message.attachment.id}/download`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 flex items-center gap-2 rounded-lg border border-hairline bg-elevated px-2.5 py-2 kc-transition hover:border-hairline-strong"
          >
            <FileText className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-medium text-ink">
                {message.attachment.name}
              </span>
              <span className="tnum block text-[11px] text-ink-tertiary">
                {formatBytes(message.attachment.sizeBytes)}
              </span>
            </span>
            <Download className="h-3.5 w-3.5 shrink-0 text-ink-tertiary" aria-hidden="true" />
          </a>
        ) : null}
        <p className={cn('tnum mt-1 text-right text-[10px]', mine ? 'text-ink-tertiary' : 'text-ink-tertiary')}>
          {formatClock(message.createdAt)}
        </p>
      </div>
    </div>
  )
}
