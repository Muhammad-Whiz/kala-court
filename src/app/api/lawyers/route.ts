import type { NextRequest } from 'next/server'
import { ok, handleApiError } from '@/lib/api'
import { fetchDirectoryLawyers } from '@/components/network/directory-data'

export const dynamic = 'force-dynamic'

// Public lawyer directory. Only VERIFIED lawyer profiles belonging to
// ACTIVE users are ever returned. No auth required.
export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams
    const result = await fetchDirectoryLawyers({
      q: sp.get('q') ?? undefined,
      city: sp.get('city') ?? undefined,
      country: sp.get('country') ?? undefined,
      practice: sp.get('practice') ?? undefined,
      language: sp.get('language') ?? undefined,
      page: Number.parseInt(sp.get('page') ?? '1', 10) || 1,
      pageSize: Number.parseInt(sp.get('pageSize') ?? '12', 10) || 12,
    })
    return ok(result)
  } catch (error) {
    return handleApiError(error)
  }
}
