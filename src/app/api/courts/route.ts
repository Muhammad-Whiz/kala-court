import type { NextRequest } from 'next/server'
import { ok, handleApiError } from '@/lib/api'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

// Public court directory. Returns the active reference courts with their
// jurisdiction information. No auth required, mirrors /api/lawyers.
export async function GET(request: NextRequest) {
  try {
    const level = request.nextUrl.searchParams.get('level') ?? ''
    const province = request.nextUrl.searchParams.get('province') ?? ''

    const courts = await db.court.findMany({
      where: {
        active: true,
        ...(level ? { level } : {}),
        ...(province ? { province } : {}),
      },
      orderBy: [{ level: 'asc' }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        level: true,
        country: true,
        province: true,
        city: true,
        jurisdictionNotes: true,
        address: true,
      },
    })

    return ok({ items: courts, total: courts.length })
  } catch (error) {
    return handleApiError(error)
  }
}
