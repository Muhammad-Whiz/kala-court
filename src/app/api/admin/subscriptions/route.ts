import { NextRequest } from 'next/server'
import { ok, withRole } from '@/lib/api'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  return withRole(['ADMIN'], async () => {
    const url = new URL(request.url)
    const status = url.searchParams.get('status')?.trim() ?? ''
    const page = Math.max(1, Number(url.searchParams.get('page') ?? '1') || 1)
    const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get('pageSize') ?? '20') || 20))

    const where = status ? { status } : {}

    const [total, subscriptions] = await Promise.all([
      db.subscription.count({ where }),
      db.subscription.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          user: { select: { id: true, name: true, email: true, role: true } },
          plan: {
            select: { id: true, key: true, name: true, priceMonthly: true, currency: true },
          },
        },
      }),
    ])

    return ok({
      items: subscriptions,
      total,
      page,
      pageSize,
      pages: Math.max(1, Math.ceil(total / pageSize)),
    })
  })
}
