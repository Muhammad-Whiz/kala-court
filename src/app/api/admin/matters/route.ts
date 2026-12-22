import { NextRequest } from 'next/server'
import { ok, withRole } from '@/lib/api'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  return withRole(['ADMIN'], async () => {
    const url = new URL(request.url)
    const q = url.searchParams.get('q')?.trim() ?? ''
    const status = url.searchParams.get('status')?.trim() ?? ''
    const page = Math.max(1, Number(url.searchParams.get('page') ?? '1') || 1)
    const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get('pageSize') ?? '20') || 20))

    const where = {
      ...(status ? { status } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q } },
              { reference: { contains: q } },
              { opposingParty: { contains: q } },
              { client: { name: { contains: q } } },
              { lawyer: { name: { contains: q } } },
            ],
          }
        : {}),
    }

    const [total, matters] = await Promise.all([
      db.matter.count({ where }),
      db.matter.findMany({
        where,
        select: {
          id: true,
          reference: true,
          title: true,
          status: true,
          priority: true,
          jurisdiction: true,
          openedAt: true,
          closedAt: true,
          client: { select: { id: true, name: true, email: true } },
          lawyer: { select: { id: true, name: true, email: true } },
          practiceArea: { select: { name: true } },
          _count: { select: { documents: true, hearings: true, tasks: true } },
        },
        orderBy: { openedAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ])

    return ok({
      items: matters,
      total,
      page,
      pageSize,
      pages: Math.max(1, Math.ceil(total / pageSize)),
    })
  })
}
