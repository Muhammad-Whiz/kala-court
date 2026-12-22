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
      ...(status ? { verificationStatus: status } : {}),
      ...(q
        ? {
            OR: [
              { user: { name: { contains: q } } },
              { user: { email: { contains: q } } },
              { city: { contains: q } },
              { barCouncil: { contains: q } },
              { barNumber: { contains: q } },
              { firmName: { contains: q } },
            ],
          }
        : {}),
    }

    const [total, lawyers] = await Promise.all([
      db.lawyerProfile.count({ where }),
      db.lawyerProfile.findMany({
        where,
        select: {
          id: true,
          verificationStatus: true,
          verificationNotes: true,
          verifiedAt: true,
          barCouncil: true,
          barNumber: true,
          city: true,
          country: true,
          yearsExperience: true,
          specializations: true,
          firmName: true,
          ratingAvg: true,
          ratingCount: true,
          acceptingClients: true,
          createdAt: true,
          user: { select: { id: true, name: true, email: true, status: true } },
          _count: { select: { credentials: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ])

    return ok({
      items: lawyers,
      total,
      page,
      pageSize,
      pages: Math.max(1, Math.ceil(total / pageSize)),
    })
  })
}
