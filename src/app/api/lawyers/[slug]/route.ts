import type { NextRequest } from 'next/server'
import { ok, fail, handleApiError } from '@/lib/api'
import { fetchPublicLawyerProfile } from '@/components/network/directory-data'

export const dynamic = 'force-dynamic'

// Public lawyer profile. Non-verified or inactive lawyers resolve to 404
// exactly like a missing record: no existence leak.
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params
    if (!slug) return fail('Lawyer not found', 404, 'NOT_FOUND')

    const profile = await fetchPublicLawyerProfile(slug)
    if (!profile) return fail('Lawyer not found', 404, 'NOT_FOUND')

    return ok(profile)
  } catch (error) {
    return handleApiError(error)
  }
}
