import { db } from '@/lib/db'
import { ok, fail } from '@/lib/api'

export const dynamic = 'force-dynamic'

// Public research source detail for the knowledge library. Published entries
// only; drafts are never exposed through this endpoint.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const source = await db.researchSource.findUnique({ where: { id } })

    if (!source || source.status !== 'PUBLISHED') {
      return fail('This entry does not exist or is not published.', 404, 'NOT_FOUND')
    }

    return ok({
      id: source.id,
      title: source.title,
      type: source.type,
      jurisdiction: source.jurisdiction,
      country: source.country,
      publishedYear: source.publishedYear,
      sourceUrl: source.sourceUrl,
      summary: source.summary,
      content: source.content,
    })
  } catch (error) {
    console.error('[public-research-source]', error)
    return fail('The entry could not be loaded.', 500, 'INTERNAL_ERROR')
  }
}
