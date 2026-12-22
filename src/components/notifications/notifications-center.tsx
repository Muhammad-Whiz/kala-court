'use client'

import * as React from 'react'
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
  Inbox,
  type LucideIcon,
} from 'lucide-react'
import { PageHeader } from '@/components/kala/page-header'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import { apiGet, apiPatch, apiPost, formatDateTime } from '@/lib/api-client'
import type { NotificationRow } from '@/components/notifications/notification-bell'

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

export function NotificationsCenter() {
  const router = useRouter()
  const [tab, setTab] = React.useState<'all' | 'unread'>('all')
  const [items, setItems] = React.useState<NotificationRow[]>([])
  const [unreadCount, setUnreadCount] = React.useState(0)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  const load = React.useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await apiGet<{ items: NotificationRow[]; unreadCount: number }>(
        tab === 'unread' ? '/api/notifications?unread=true' : '/api/notifications'
      )
      setItems(data.items)
      setUnreadCount(data.unreadCount)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load notifications')
    } finally {
      setLoading(false)
    }
  }, [tab])

  React.useEffect(() => {
    load()
  }, [load])

  async function openItem(item: NotificationRow) {
    if (!item.readAt) {
      setUnreadCount((current) => Math.max(0, current - 1))
      setItems((current) =>
        current.map((row) =>
          row.id === item.id ? { ...row, readAt: new Date().toISOString() } : row
        )
      )
      try {
        await apiPatch(`/api/notifications/${item.id}`)
      } catch {
        // Reconciled on next load.
      }
    }
    if (item.link) router.push(item.link)
  }

  async function markAllRead() {
    try {
      await apiPost('/api/notifications/read-all')
      await load()
    } catch {
      setError('Could not mark notifications as read. Try again.')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Kala OS"
        title="Notifications"
        description="Activity across your matters, consultations, messages and account. Unread entries are highlighted."
        actions={
          <Button
            variant="outline"
            className="rounded-full"
            onClick={markAllRead}
            disabled={unreadCount === 0 || loading}
          >
            Mark all read{unreadCount > 0 ? ` (${unreadCount})` : ''}
          </Button>
        }
      />

      <div className="flex items-center justify-between gap-4">
        <Tabs value={tab} onValueChange={(value) => setTab(value as 'all' | 'unread')}>
          <TabsList className="rounded-full">
            <TabsTrigger value="all" className="rounded-full">All</TabsTrigger>
            <TabsTrigger value="unread" className="rounded-full">
              Unread{unreadCount > 0 ? ` · ${unreadCount}` : ''}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {error ? (
        <div className="rounded-xl border border-crimson-tint bg-crimson-tint px-4 py-3 text-sm text-crimson">
          {error}
        </div>
      ) : null}

      {loading && items.length === 0 ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-surface" />
          ))}
        </div>
      ) : !error && items.length === 0 ? (
        <div className="kc-card flex flex-col items-center gap-3 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gold-tint">
            <Inbox className="h-5 w-5 text-gold" aria-hidden="true" />
          </span>
          <p className="text-sm font-medium text-ink">
            {tab === 'unread' ? 'No unread notifications' : 'No notifications yet'}
          </p>
          <p className="max-w-[46ch] text-[13px] leading-relaxed text-ink-secondary">
            {tab === 'unread'
              ? 'You are all caught up. New activity will be highlighted here.'
              : 'When a lawyer responds to a consultation, a message arrives, or a hearing is scheduled, the notification appears here and on the bell in the header.'}
          </p>
        </div>
      ) : (
        <div className="kc-card divide-y divide-hairline overflow-hidden p-0">
          {items.map((item) => {
            const Icon = iconFor(item.type)
            const unread = !item.readAt
            return (
              <button
                key={item.id}
                onClick={() => openItem(item)}
                className={cn(
                  'flex w-full items-start gap-3.5 px-5 py-4 text-left kc-transition hover:bg-surface',
                  unread && 'bg-gold-tint/40'
                )}
              >
                <span
                  className={cn(
                    'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
                    unread ? 'bg-gold-tint text-gold' : 'bg-surface text-ink-tertiary'
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span
                      className={cn(
                        'text-[14px]',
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
                    <span className="mt-1 block text-[13px] leading-relaxed text-ink-secondary">
                      {item.body}
                    </span>
                  ) : null}
                  <span className="mt-1.5 block text-[11.5px] text-ink-tertiary tnum">
                    {typeLabel(item.type)} · {formatDateTime(item.createdAt)}
                  </span>
                </span>
                {item.link ? (
                  <span className="hidden shrink-0 self-center text-[12px] font-medium text-gold sm:block">
                    Open
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
