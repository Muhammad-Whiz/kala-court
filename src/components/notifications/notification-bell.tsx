'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Bell,
  Scale,
  Briefcase,
  MessageSquare,
  Gavel,
  CalendarClock,
  BadgeCheck,
  Receipt,
  type LucideIcon,
} from 'lucide-react'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { apiGet, apiPatch, apiPost, formatDateTime } from '@/lib/api-client'

export interface NotificationRow {
  id: string
  type: string
  title: string
  body: string | null
  link: string | null
  readAt: string | null
  createdAt: string
}

const TYPE_ICONS: Record<string, LucideIcon> = {
  CONSULTATION_REQUESTED: Scale,
  CONSULTATION_ACCEPTED: Scale,
  CONSULTATION_DECLINED: Scale,
  CONSULTATION_COMPLETED: Scale,
  CONSULTATION_CANCELLED: Scale,
  ENGAGEMENT_PROPOSED: Briefcase,
  ENGAGEMENT_ACCEPTED: Briefcase,
  ENGAGEMENT_DECLINED: Briefcase,
  ENGAGEMENT_ACTIVE: Briefcase,
  ENGAGEMENT_COMPLETED: Briefcase,
  ENGAGEMENT_TERMINATED: Briefcase,
  MESSAGE_RECEIVED: MessageSquare,
  HEARING_SCHEDULED: Gavel,
  DEADLINE_ADDED: CalendarClock,
  VERIFICATION_APPROVED: BadgeCheck,
  VERIFICATION_REJECTED: BadgeCheck,
  SUBSCRIPTION_ACTIVATED: Receipt,
}

function iconFor(type: string): LucideIcon {
  return TYPE_ICONS[type] ?? Bell
}

function typeLabel(type: string): string {
  const words = type.replaceAll('_', ' ').toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/**
 * Notification bell for the application header. Polls the unread counter
 * every sixty seconds and on window focus, and loads the latest entries when
 * opened. Clicking an unread entry marks it read before navigating.
 */
export function NotificationBell() {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [count, setCount] = React.useState(0)
  const [items, setItems] = React.useState<NotificationRow[]>([])
  const [loading, setLoading] = React.useState(false)

  const refreshCount = React.useCallback(async () => {
    try {
      const data = await apiGet<{ count: number }>('/api/notifications/unread-count')
      setCount(data.count)
    } catch {
      // A failed poll keeps the last known count; the next cycle retries.
    }
  }, [])

  const loadItems = React.useCallback(async () => {
    setLoading(true)
    try {
      const data = await apiGet<{ items: NotificationRow[]; unreadCount: number }>(
        '/api/notifications'
      )
      setItems(data.items.slice(0, 10))
      setCount(data.unreadCount)
    } catch {
      // Leave the previous list in place on failure.
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    refreshCount()
    const interval = window.setInterval(refreshCount, 60000)
    const onFocus = () => refreshCount()
    window.addEventListener('focus', onFocus)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', onFocus)
    }
  }, [refreshCount])

  async function openItem(item: NotificationRow) {
    setOpen(false)
    if (!item.readAt) {
      setCount((current) => Math.max(0, current - 1))
      try {
        await apiPatch(`/api/notifications/${item.id}`)
      } catch {
        // Read state will reconcile on the next poll.
      }
    }
    if (item.link) router.push(item.link)
  }

  async function markAllRead() {
    try {
      await apiPost('/api/notifications/read-all')
      setItems((current) =>
        current.map((item) => ({ ...item, readAt: item.readAt ?? new Date().toISOString() }))
      )
      setCount(0)
    } catch {
      // The next poll reconciles.
    }
  }

  return (
    <Popover open={open} onOpenChange={(next) => {
      setOpen(next)
      if (next) loadItems()
    }}>
      <PopoverTrigger asChild>
        <button
          className="relative rounded-full border border-hairline bg-elevated p-2 kc-transition hover:border-hairline-strong"
          aria-label={`Notifications${count > 0 ? `, ${count} unread` : ''}`}
        >
          <Bell className="h-4 w-4 text-ink" />
          {count > 0 ? (
            <span className="absolute -right-1 -top-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-crimson px-1 text-[10px] font-semibold text-white tnum">
              {count > 99 ? '99+' : count}
            </span>
          ) : null}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[380px] p-0">
        <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
          <p className="text-sm font-medium text-ink">Notifications</p>
          {count > 0 ? (
            <button
              onClick={markAllRead}
              className="text-xs font-medium text-gold hover:text-gold-hover kc-transition"
            >
              Mark all read
            </button>
          ) : null}
        </div>

        <div className="scroll-slim max-h-[380px] overflow-y-auto">
          {loading && items.length === 0 ? (
            <p className="px-4 py-6 text-center text-[13px] text-ink-tertiary">Loading…</p>
          ) : items.length === 0 ? (
            <p className="px-4 py-6 text-center text-[13px] text-ink-tertiary">
              No notifications yet. Activity on your matters, consultations and
              messages will appear here.
            </p>
          ) : (
            items.map((item) => {
              const Icon = iconFor(item.type)
              const unread = !item.readAt
              return (
                <button
                  key={item.id}
                  onClick={() => openItem(item)}
                  className={cn(
                    'flex w-full items-start gap-3 border-b border-hairline px-4 py-3 text-left kc-transition last:border-b-0 hover:bg-surface',
                    unread && 'bg-gold-tint/40'
                  )}
                >
                  <span
                    className={cn(
                      'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                      unread ? 'bg-gold-tint text-gold' : 'bg-surface text-ink-tertiary'
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span
                        className={cn(
                          'truncate text-[13.5px]',
                          unread ? 'font-semibold text-ink' : 'text-ink'
                        )}
                      >
                        {item.title}
                      </span>
                      {unread ? (
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold" aria-hidden="true" />
                      ) : null}
                    </span>
                    {item.body ? (
                      <span className="mt-0.5 line-clamp-2 block text-[12.5px] leading-relaxed text-ink-secondary">
                        {item.body}
                      </span>
                    ) : null}
                    <span className="mt-1 block text-[11px] text-ink-tertiary tnum">
                      {typeLabel(item.type)} · {formatDateTime(item.createdAt)}
                    </span>
                  </span>
                </button>
              )
            })
          )}
        </div>

        <div className="border-t border-hairline px-4 py-2.5">
          <Link
            href="/dashboard/notifications"
            onClick={() => setOpen(false)}
            className="block text-center text-[13px] font-medium text-gold hover:text-gold-hover kc-transition"
          >
            View all notifications
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  )
}
