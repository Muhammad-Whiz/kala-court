'use client'

// Two-pane confidential messenger: conversation list on the left (search,
// unread badges, matter chips) and the active thread on the right. On mobile
// the thread slides over the list with a back button.

import * as React from 'react'
import { apiGet } from '@/lib/api-client'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { EmptyState } from '@/components/kala/empty-state'
import { NewConversationDialog } from './new-conversation-dialog'
import { ThreadView } from './thread-view'
import { cn } from '@/lib/utils'
import {
  MessageSquare,
  MessageSquarePlus,
  MessagesSquare,
  Search,
} from 'lucide-react'
import { relativeTime, type ConversationSummary } from './types'

const LIST_POLL_INTERVAL_MS = 15000

export function Messenger({ currentUserId }: { currentUserId: string }) {
  const [conversations, setConversations] = React.useState<
    ConversationSummary[] | null
  >(null)
  const [listError, setListError] = React.useState<string | null>(null)
  const [search, setSearch] = React.useState('')
  const [activeId, setActiveId] = React.useState<string | null>(null)
  const [mobileThreadOpen, setMobileThreadOpen] = React.useState(false)
  const [dialogOpen, setDialogOpen] = React.useState(false)

  const loadConversations = React.useCallback(async () => {
    try {
      const data = await apiGet<{ conversations: ConversationSummary[] }>(
        '/api/conversations'
      )
      setConversations(data.conversations)
      setListError(null)
    } catch (err) {
      setListError(
        err instanceof Error ? err.message : 'Could not load conversations.'
      )
    }
  }, [])

  React.useEffect(() => {
    loadConversations()
  }, [loadConversations])

  // Keep unread badges and previews fresh.
  React.useEffect(() => {
    const interval = setInterval(() => {
      if (document.hidden) return
      loadConversations()
    }, LIST_POLL_INTERVAL_MS)
    return () => clearInterval(interval)
  }, [loadConversations])

  const filtered = React.useMemo(() => {
    if (!conversations) return []
    const query = search.trim().toLowerCase()
    if (!query) return conversations
    return conversations.filter((c) =>
      c.counterpartyName.toLowerCase().includes(query) ||
      (c.matterReference ?? '').toLowerCase().includes(query) ||
      c.title.toLowerCase().includes(query)
    )
  }, [conversations, search])

  function openConversation(id: string) {
    setActiveId(id)
    setMobileThreadOpen(true)
  }

  function handleCreated(id: string) {
    setDialogOpen(false)
    loadConversations()
    setActiveId(id)
    setMobileThreadOpen(true)
  }

  const totalUnread = (conversations ?? []).reduce(
    (sum, c) => sum + c.unreadCount,
    0
  )

  return (
    <div className="kc-card flex h-[560px] overflow-hidden md:h-[calc(100vh-15rem)] md:min-h-[540px]">
      {/* Conversation list */}
      <aside
        className={cn(
          'flex w-full flex-col border-r border-hairline md:flex md:w-[320px] lg:w-[350px]',
          mobileThreadOpen && 'hidden md:flex'
        )}
        aria-label="Conversations"
      >
        <div className="flex items-center gap-2 border-b border-hairline p-3">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-tertiary"
              aria-hidden="true"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name or matter"
              aria-label="Search conversations"
              className="h-10 w-full rounded-full border border-hairline bg-elevated pl-9 pr-3 text-sm text-ink placeholder:text-ink-tertiary focus:border-hairline-strong focus:outline-none focus:ring-2 focus:ring-gold/25"
            />
          </div>
          <Button
            size="icon"
            className="shrink-0 rounded-full"
            onClick={() => setDialogOpen(true)}
            aria-label="New conversation"
          >
            <MessageSquarePlus className="h-4 w-4" />
          </Button>
        </div>

        <ScrollArea className="min-h-0 flex-1">
          <div className="scroll-slim">
            {conversations === null && !listError ? (
              <div className="space-y-1 p-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-start gap-3 rounded-xl p-3">
                    <Skeleton className="h-9 w-9 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-28" />
                      <Skeleton className="h-3 w-40" />
                    </div>
                  </div>
                ))}
              </div>
            ) : listError ? (
              <div className="p-4">
                <p className="text-sm text-crimson">{listError}</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3 rounded-full"
                  onClick={() => loadConversations()}
                >
                  Try again
                </Button>
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-4 pt-2">
                {search.trim() ? (
                  <p className="py-6 text-center text-sm text-ink-secondary">
                    No conversations match your search.
                  </p>
                ) : (
                  <EmptyState
                    icon={MessagesSquare}
                    className="border-0 bg-transparent px-4 py-10"
                    title="No conversations yet"
                    description="Conversations appear here once you message a client or lawyer you work with."
                    action={
                      <Button
                        className="rounded-full"
                        onClick={() => setDialogOpen(true)}
                      >
                        New conversation
                      </Button>
                    }
                  />
                )}
              </div>
            ) : (
              <ul className="flex flex-col">
                {filtered.map((conversation) => {
                  const active = conversation.id === activeId
                  return (
                    <li key={conversation.id}>
                      <button
                        type="button"
                        onClick={() => openConversation(conversation.id)}
                        aria-current={active ? 'true' : undefined}
                        className={cn(
                          'w-full border-b border-hairline px-4 py-3.5 text-left kc-transition hover:bg-canvas/70',
                          active && 'bg-canvas'
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-ink">
                              {conversation.counterpartyName}
                            </p>
                            <p className="truncate text-xs text-ink-tertiary">
                              {conversation.lastMessage
                                ? `${conversation.lastMessage.mine ? 'You: ' : ''}${conversation.lastMessage.body}`
                                : 'No messages yet'}
                            </p>
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-1">
                            <span className="tnum text-[11px] text-ink-tertiary">
                              {relativeTime(conversation.lastMessageAt)}
                            </span>
                            {conversation.unreadCount > 0 ? (
                              <span className="tnum inline-flex min-w-5 justify-center rounded-full bg-gold px-1.5 py-0.5 text-[10px] font-bold text-dark-canvas">
                                {conversation.unreadCount}
                              </span>
                            ) : null}
                          </div>
                        </div>
                        <div className="mt-1.5 flex items-center gap-1.5">
                          {conversation.matterReference ? (
                            <span className="tnum inline-flex rounded-full border border-hairline bg-elevated px-2 py-0.5 text-[10px] font-semibold text-ink-secondary">
                              {conversation.matterReference}
                            </span>
                          ) : null}
                          <span className="text-[10px] font-medium uppercase tracking-wide text-ink-tertiary">
                            {conversation.type === 'CLIENT_LAWYER'
                              ? 'Client and lawyer'
                              : conversation.type}
                          </span>
                        </div>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </ScrollArea>

        {totalUnread > 0 ? (
          <div className="border-t border-hairline px-4 py-2.5">
            <p className="tnum text-[11px] text-ink-tertiary">
              {totalUnread} unread {totalUnread === 1 ? 'message' : 'messages'}
            </p>
          </div>
        ) : null}
      </aside>

      {/* Active thread */}
      <section
        className={cn(
          'min-w-0 flex-1 md:flex',
          mobileThreadOpen ? 'flex' : 'hidden'
        )}
        aria-label="Conversation"
      >
        {activeId ? (
          <ThreadView
            key={activeId}
            conversationId={activeId}
            currentUserId={currentUserId}
            onBack={() => setMobileThreadOpen(false)}
            onChanged={() => loadConversations()}
          />
        ) : (
          <div className="hidden h-full w-full items-center justify-center p-6 md:flex">
            <EmptyState
              icon={MessageSquare}
              className="border-0 bg-transparent"
              title="Select a conversation"
              description="Pick a thread on the left, or start a new one with a client or lawyer you work with."
              action={
                <Button className="rounded-full" onClick={() => setDialogOpen(true)}>
                  New conversation
                </Button>
              }
            />
          </div>
        )}
      </section>

      <NewConversationDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onCreated={handleCreated}
      />
    </div>
  )
}
