import { fail, handleApiError, ok } from '@/lib/api'
import { db } from '@/lib/db'

type RouteContext = { params: Promise<{ id: string }> }

// Public endpoint: full content of a single published source.
export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params

    const source = await db.researchSource.findFirst({
      where: { id, status: 'PUBLISHED' },
    })

    if (!source) {
      return fail('Source not found', 404, 'NOT_FOUND')
    }

    return ok({
      source: {
        id: source.id,
        title: source.title,
        type: source.type,
        jurisdiction: source.jurisdiction,
        country: source.country,
        sourceUrl: source.sourceUrl,
        summary: source.summary,
        content: source.content,
        tags: source.tags
          ? source.tags.split(',').map((tag) => tag.trim()).filter(Boolean)
          : [],
        publishedYear: source.publishedYear,
        createdAt: source.createdAt,
        updatedAt: source.updatedAt,
      },
    })
  } catch (error) {
    return handleApiError(error)
  }
}
