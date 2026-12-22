import { fail, ok, withUser } from '@/lib/api'
import { audit } from '@/lib/audit'
import { db } from '@/lib/db'

type RouteContext = { params: Promise<{ id: string }> }

// Owner view: the collection with its full source rows.
export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params
  return withUser(async (user) => {
    const collection = await db.researchCollection.findFirst({
      where: { id, userId: user.id },
      include: {
        items: {
          orderBy: { addedAt: 'desc' },
          include: { source: true },
        },
      },
    })

    if (!collection) {
      return fail('Collection not found', 404, 'NOT_FOUND')
    }

    return ok({
      collection: {
        id: collection.id,
        name: collection.name,
        description: collection.description,
        createdAt: collection.createdAt,
        updatedAt: collection.updatedAt,
        items: collection.items.map((item) => ({
          id: item.id,
          sourceId: item.sourceId,
          note: item.note,
          addedAt: item.addedAt,
          source: {
            id: item.source.id,
            title: item.source.title,
            type: item.source.type,
            jurisdiction: item.source.jurisdiction,
            country: item.source.country,
            sourceUrl: item.source.sourceUrl,
            summary: item.source.summary,
            content: item.source.content,
            tags: item.source.tags
              ? item.source.tags.split(',').map((tag) => tag.trim()).filter(Boolean)
              : [],
            publishedYear: item.source.publishedYear,
          },
        })),
      },
    })
  })
}

export async function DELETE(request: Request, context: RouteContext) {
  const { id } = await context.params
  return withUser(async (user) => {
    const collection = await db.researchCollection.findFirst({
      where: { id, userId: user.id },
      select: { id: true, name: true },
    })

    if (!collection) {
      return fail('Collection not found', 404, 'NOT_FOUND')
    }

    await db.researchCollection.delete({ where: { id: collection.id } })

    await audit({
      actorId: user.id,
      action: 'research.collection.deleted',
      entity: 'ResearchCollection',
      entityId: collection.id,
      metadata: { name: collection.name },
      userAgent: request.headers.get('user-agent') ?? undefined,
    })

    return ok({ deleted: true })
  })
}
