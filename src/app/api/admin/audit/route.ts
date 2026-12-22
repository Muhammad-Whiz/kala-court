import { NextRequest } from 'next/server'
import { ok, withRole } from '@/lib/api'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  return withRole(['ADMIN'], async () => {
    const url = new URL(request.url)
    const action = url.searchParams.get('action')?.trim() ?? ''
    const q = url.searchParams.get('q')?.trim() ?? ''
    const page = Math.max(1, Number(url.searchParams.get('page') ?? '1') || 1)
    const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get('pageSize') ?? '30') || 30))

    const where = {
      ...(action ? { action: { contains: action } } : {}),
      ...(q
        ? {
            OR: [
              { actorEmail: { contains: q } },
              { actor: { name: { contains: q } } },
              { entity: { contains: q } },
              { entityId: { contains: q } },
            ],
          }
        : {}),
    }

    const [total, entries] = await Promise.all([
      db.auditLog.count({ where }),
      db.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { actor: { select: { name: true, email: true } } },
      }),
    ])

    return ok({
      items: entries.map((entry) => ({
        id: entry.id,
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId,
        ip: entry.ip,
        metadata: entry.metadata,
        actorName: entry.actor?.name ?? entry.actorEmail ?? 'System',
        actorEmail: entry.actor?.email ?? entry.actorEmail,
        createdAt: entry.createdAt,
      })),
      total,
      page,
      pageSize,
      pages: Math.max(1, Math.ceil(total / pageSize)),
    })
  })
}
