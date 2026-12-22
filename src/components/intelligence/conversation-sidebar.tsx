'use client'

import * as React from 'react'
import Link from 'next/link'
import { Loader2, MessageSquarePlus, Trash2 } from 'lucide-react'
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
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { modeLabel, timeAgo } from './mode-config'
import type { AiUsageSummary, ConversationSummary } from './types'

interface ConversationSidebarProps {
  conversations: ConversationSummary[]
  loading: boolean
  activeId: string | null
  usage: AiUsageSummary | null
  onSelect: (id: string) => void
  onNew: () => void
  onDelete: (id: string) => Promise<void> | void
  className?: string
}

export function ConversationSidebar({
  conversations,
  loading,
  activeId,
  usage,
  onSelect,
  onNew,
  onDelete,
  className,
}: ConversationSidebarProps) {
  const [pendingDelete, setPendingDelete] = React.useState<ConversationSummary | null>(null)
  const [deleting, setDeleting] = React.useState(false)

  const quotaExceeded = usage ? usage.used >= usage.limit : false
  const quotaPercent = usage && usage.limit > 0 ? Math.min(100, Math.round((usage.used / usage.limit) * 100)) : 0

  async function confirmDelete() {
    if (!pendingDelete) return
    setDeleting(true)
    try {
      await onDelete(pendingDelete.id)
    } finally {
      setDeleting(false)
      setPendingDelete(null)
    }
  }

  return (
    <div className={cn('flex h-full flex-col gap-3', className)}>
      <Button
        onClick={onNew}
        variant="outline"
        className="w-full justify-start rounded-xl border-hairline bg-elevated font-medium text-ink hover:border-hairline-strong hover:bg-surface"
      >
        <MessageSquarePlus className="h-4 w-4 text-gold" aria-hidden="true" />
        New conversation
      </Button>

      <div
        className="scroll-slim -mr-1 min-h-0 flex-1 overflow-y-auto pr-1"
        aria-label="Conversation history"
        role="list"
      >
        {loading ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-16 rounded-xl" />
            <Skeleton className="h-16 rounded-xl" />
            <Skeleton className="h-16 rounded-xl" />
          </div>
        ) : conversations.length === 0 ? (
          <div className="rounded-xl border border-dashed border-hairline-strong bg-elevated px-4 py-6 text-center">
            <p className="text-sm font-medium text-ink">No conversations yet</p>
            <p className="mt-1 text-xs leading-relaxed text-ink-tertiary">
              Ask your first legal question and it will appear here.
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {conversations.map((conversation) => {
              const active = conversation.id === activeId
              return (
                <li key={conversation.id} role="listitem" className="group relative">
                  <button
                    type="button"
                    onClick={() => onSelect(conversation.id)}
                    aria-current={active ? 'true' : undefined}
                    className={cn(
                      'kc-transition w-full rounded-xl border p-3 pr-9 text-left',
                      active
                        ? 'border-gold/60 bg-gold-tint'
                        : 'border-hairline bg-elevated hover:border-hairline-strong hover:bg-surface'
                    )}
                  >
                    <span className="block truncate text-[13px] font-medium text-ink">
                      {conversation.title}
                    </span>
                    <span className="mt-1.5 flex items-center gap-2 text-[11px] text-ink-tertiary">
                      <span className="tnum">{timeAgo(conversation.updatedAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{conversation.messageCount} messages</span>
                    </span>
                    <span className="mt-1.5 inline-flex items-center rounded-full border border-hairline bg-surface px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-secondary">
                      {modeLabel(conversation.mode)}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingDelete(conversation)}
                    aria-label={`Delete conversation: ${conversation.title}`}
                    className="absolute right-2 top-2 rounded-md p-1.5 text-ink-tertiary opacity-0 transition-opacity hover:bg-surface hover:text-crimson focus-visible:opacity-100 group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <div className="rounded-xl bg-surface p-3.5" aria-label="Monthly AI quota">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-tertiary">
            Monthly AI quota
          </p>
          {usage ? (
            <p className="tnum text-[13px] font-semibold text-ink">
              {usage.used}
              <span className="text-ink-tertiary"> / {usage.limit}</span>
            </p>
          ) : (
            <Skeleton className="h-4 w-12" />
          )}
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-elevated">
          <div
            className={cn('h-full rounded-full kc-transition', quotaExceeded ? 'bg-crimson' : 'bg-gold')}
            style={{ width: `${quotaPercent}%` }}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={usage?.limit ?? 100}
            aria-valuenow={usage?.used ?? 0}
            aria-label="AI queries used this month"
          />
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-ink-tertiary">
          {usage
            ? `${usage.planName} plan. Queries reset at the start of each month.`
            : 'Loading plan details.'}
        </p>
        {quotaExceeded ? (
          <Link
            href="/dashboard/billing"
            className="mt-2 inline-block text-[12px] font-semibold text-crimson hover:underline"
          >
            Quota reached. Upgrade your plan to continue.
          </Link>
        ) : null}
      </div>

      <AlertDialog open={Boolean(pendingDelete)} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this conversation?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete ? `"${pendingDelete.title}" and all of its messages will be permanently removed. This cannot be undone.` : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={(event) => {
                event.preventDefault()
                void confirmDelete()
              }}
              className="bg-crimson text-white hover:bg-crimson/90"
            >
              {deleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
