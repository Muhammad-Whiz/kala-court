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

    const [total, reviews, pendingCount] = await Promise.all([
      db.review.count({ where }),
      db.review.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          lawyer: { select: { id: true, name: true, email: true } },
          client: { select: { id: true, name: true, email: true } },
          matter: { select: { id: true, reference: true, title: true } },
        },
      }),
      db.review.count({ where: { status: 'PENDING' } }),
    ])

    return ok({
      items: reviews,
      pendingCount,
      total,
      page,
      pageSize,
      pages: Math.max(1, Math.ceil(total / pageSize)),
    })
  })
}
