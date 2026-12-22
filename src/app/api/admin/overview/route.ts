import { ok, withRole } from '@/lib/api'
import { db } from '@/lib/db'

export async function GET() {
  return withRole(['ADMIN'], async () => {
    const [
      totalUsers,
      usersByRole,
      pendingUsers,
      lawyerStatusRows,
      mattersByStatusRows,
      activeSubscriptions,
      invoicesByStatusRows,
      newContacts,
      totalContacts,
      openVerificationRequests,
      recentAuditRows,
    ] = await Promise.all([
      db.user.count(),
      db.user.groupBy({ by: ['role'], _count: { _all: true } }),
      db.user.count({ where: { status: 'PENDING_VERIFICATION' } }),
      db.lawyerProfile.groupBy({ by: ['verificationStatus'], _count: { _all: true } }),
      db.matter.groupBy({ by: ['status'], _count: { _all: true } }),
      db.subscription.findMany({
        where: { status: 'ACTIVE' },
        select: { plan: { select: { key: true, name: true } } },
      }),
      db.invoice.groupBy({
        by: ['status'],
        _count: { _all: true },
        _sum: { amount: true },
      }),
      db.contactMessage.count({ where: { status: 'NEW' } }),
      db.contactMessage.count(),
      db.verificationRequest.count({
        where: { status: { in: ['SUBMITTED', 'UNDER_REVIEW'] } },
      }),
      db.auditLog.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: { actor: { select: { name: true, email: true } } },
      }),
    ])

    const planMap = new Map<string, { key: string; name: string; count: number }>()
    for (const row of activeSubscriptions) {
      const existing = planMap.get(row.plan.key)
      if (existing) {
        existing.count += 1
      } else {
        planMap.set(row.plan.key, { key: row.plan.key, name: row.plan.name, count: 1 })
      }
    }

    const mattersTotal = mattersByStatusRows.reduce((sum, row) => sum + row._count._all, 0)
    const lawyersTotal = lawyerStatusRows.reduce((sum, row) => sum + row._count._all, 0)

    return ok({
      users: {
        total: totalUsers,
        pendingVerification: pendingUsers,
        byRole: usersByRole
          .map((row) => ({ role: row.role, count: row._count._all }))
          .sort((a, b) => b.count - a.count),
      },
      lawyers: {
        total: lawyersTotal,
        verified: lawyerStatusRows.find((row) => row.verificationStatus === 'VERIFIED')?._count._all ?? 0,
        byStatus: lawyerStatusRows.map((row) => ({
          status: row.verificationStatus,
          count: row._count._all,
        })),
      },
      matters: {
        total: mattersTotal,
        active: mattersByStatusRows.find((row) => row.status === 'ACTIVE')?._count._all ?? 0,
        byStatus: mattersByStatusRows.map((row) => ({
          status: row.status,
          count: row._count._all,
        })),
      },
      subscriptions: {
        activeTotal: activeSubscriptions.length,
        byPlan: [...planMap.values()].sort((a, b) => b.count - a.count),
      },
      invoices: {
        byStatus: invoicesByStatusRows
          .map((row) => ({
            status: row.status,
            count: row._count._all,
            amount: row._sum.amount ?? 0,
          }))
          .sort((a, b) => a.status.localeCompare(b.status)),
      },
      contactMessages: {
        new: newContacts,
        total: totalContacts,
      },
      verificationQueue: {
        open: openVerificationRequests,
      },
      recentAudit: recentAuditRows.map((row) => ({
        id: row.id,
        action: row.action,
        entity: row.entity,
        entityId: row.entityId,
        actorName: row.actor?.name ?? row.actorEmail ?? 'System',
        actorEmail: row.actor?.email ?? row.actorEmail,
        createdAt: row.createdAt,
        metadata: row.metadata,
      })),
    })
  })
}
