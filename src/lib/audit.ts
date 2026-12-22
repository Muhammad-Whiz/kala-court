import 'server-only'
import { db } from './db'

export async function audit(entry: {
  actorId?: string | null
  actorEmail?: string | null
  action: string
  entity?: string
  entityId?: string
  ip?: string
  userAgent?: string
  metadata?: Record<string, unknown>
}): Promise<void> {
  try {
    await db.auditLog.create({
      data: {
        actorId: entry.actorId ?? null,
        actorEmail: entry.actorEmail ?? null,
        action: entry.action,
        entity: entry.entity ?? null,
        entityId: entry.entityId ?? null,
        ip: entry.ip ?? null,
        userAgent: entry.userAgent?.slice(0, 300) ?? null,
        metadata: entry.metadata ? JSON.stringify(entry.metadata) : null,
      },
    })
  } catch (error) {
    // Audit failures must never break the primary operation.
    console.error('[audit-failed]', entry.action, error)
  }
}
