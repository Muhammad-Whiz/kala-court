import { handleApiError, ok } from '@/lib/api'
import { db } from '@/lib/db'
import { RESEARCH_TYPE } from '@/lib/constants'
import type { Prisma } from '@prisma/client'

// Public endpoint: no auth required. Returns published library sources only.
export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const q = (url.searchParams.get('q') ?? '').trim().slice(0, 120)
    const type = (url.searchParams.get('type') ?? '').trim()
    const jurisdiction = (url.searchParams.get('jurisdiction') ?? '').trim().slice(0, 80)
    const page = Math.max(1, Number(url.searchParams.get('page') ?? '1') || 1)
    const pageSize = Math.min(
      48,
      Math.max(1, Number(url.searchParams.get('pageSize') ?? '12') || 12)
    )

    const where: Prisma.ResearchSourceWhereInput = { status: 'PUBLISHED' }

    if (q) {
      // SQLite contains matching is case-insensitive for ASCII text.
      where.OR = [
        { title: { contains: q } },
        { summary: { contains: q } },
        { content: { contains: q } },
        { tags: { contains: q } },
      ]
    }

    const validTypes = Object.values(RESEARCH_TYPE) as string[]
    if (type && validTypes.includes(type)) {
      where.type = type
    }

    if (jurisdiction) {
      where.AND = [
        {
          OR: [
            { jurisdiction: { contains: jurisdiction } },
            { country: { contains: jurisdiction } },
          ],
        },
      ]
    }

    const [total, sources] = await Promise.all([
      db.researchSource.count({ where }),
      db.researchSource.findMany({
        where,
        orderBy: [{ type: 'asc' }, { title: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          title: true,
          type: true,
          jurisdiction: true,
          country: true,
          summary: true,
          tags: true,
          publishedYear: true,
        },
      }),
    ])

    return ok({
      sources: sources.map((source) => ({
        ...source,
        tags: source.tags ? source.tags.split(',').map((tag) => tag.trim()).filter(Boolean) : [],
      })),
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    })
  } catch (error) {
    return handleApiError(error)
  }
}
