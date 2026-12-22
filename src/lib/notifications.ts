// In-app notification service. Persists rows in the Notification model and
// never breaks the primary flow: a failed notification write is logged and
// swallowed so the triggering request (consultation accepted, message sent,
// hearing scheduled) still succeeds.

import { db } from './db'

export const NOTIFICATION_TYPES = [
  'CONSULTATION_REQUESTED',
  'CONSULTATION_ACCEPTED',
  'CONSULTATION_DECLINED',
  'CONSULTATION_COMPLETED',
  'CONSULTATION_CANCELLED',
  'ENGAGEMENT_PROPOSED',
  'ENGAGEMENT_ACCEPTED',
  'ENGAGEMENT_DECLINED',
  'ENGAGEMENT_ACTIVE',
  'ENGAGEMENT_COMPLETED',
  'ENGAGEMENT_TERMINATED',
  'MESSAGE_RECEIVED',
  'HEARING_SCHEDULED',
  'DEADLINE_ADDED',
  'VERIFICATION_APPROVED',
  'VERIFICATION_REJECTED',
  'SUBSCRIPTION_ACTIVATED',
] as const

export type NotificationType = (typeof NOTIFICATION_TYPES)[number]

export interface NotifyInput {
  userId: string
  type: NotificationType
  title: string
  body?: string
  link?: string
}

/** Persist one notification for one user. Failures never throw. */
export async function notify(input: NotifyInput): Promise<void> {
  if (!input.userId) return
  try {
    await db.notification.create({
      data: {
        userId: input.userId,
        type: input.type,
        title: input.title,
        body: input.body?.slice(0, 500) ?? null,
        link: input.link ?? null,
      },
    })
  } catch (error) {
    console.error('[notify] failed to persist notification', input.type, error)
  }
}

/**
 * Persist one notification for several users, skipping the actor so users do
 * not get notified about their own actions. Failures never throw.
 */
export async function notifyMany(
  userIds: string[],
  input: Omit<NotifyInput, 'userId'>,
  excludeUserId?: string
): Promise<void> {
  const targets = [...new Set(userIds.filter(Boolean))].filter(
    (userId) => userId !== excludeUserId
  )
  if (targets.length === 0) return
  for (const userId of targets) {
    await notify({ userId, ...input })
  }
}

/** English date rendering used inside notification bodies. */
export function formatDateForNotification(value: Date): string {
  return value.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}
