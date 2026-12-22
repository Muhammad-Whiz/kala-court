import { db } from '@/lib/db'
import { ok, withUser } from '@/lib/api'
import { getEntitlements } from '@/lib/entitlements'

// ---------------------------------------------------------------------------
// GET /api/documents/stats: honest usage numbers for the current user.
// Storage counts ACTIVE documents only, matching the entitlements meter.
// ---------------------------------------------------------------------------

export async function GET() {
  return withUser(async (user) => {
    const [aggregate, byCategoryRaw, entitlements] = await Promise.all([
      db.document.aggregate({
        where: { ownerId: user.id, status: 'ACTIVE' },
        _count: { id: true },
        _sum: { sizeBytes: true },
      }),
      db.document.groupBy({
        by: ['category'],
        where: { ownerId: user.id, status: 'ACTIVE' },
        _count: { id: true },
        _sum: { sizeBytes: true },
      }),
      getEntitlements(user.id),
    ])

    return ok({
      count: aggregate._count.id,
      totalBytes: aggregate._sum.sizeBytes ?? 0,
      byCategory: byCategoryRaw
        .map((row) => ({
          category: row.category,
          count: row._count.id,
          totalBytes: row._sum.sizeBytes ?? 0,
        }))
        .sort((a, b) => b.count - a.count),
      planLimitStorageMb: entitlements.limits.storageMb,
      planName: entitlements.planName,
      planKey: entitlements.planKey,
    })
  })
}
