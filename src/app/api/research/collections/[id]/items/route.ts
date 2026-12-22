import { z } from 'zod'
import { fail, ok, parseBody, withUser } from '@/lib/api'
import { db } from '@/lib/db'

type RouteContext = { params: Promise<{ id: string }> }

export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params
  return withUser(async (user) => {
    const body = await parseBody(
      request,
      z.object({
        sourceId: z.string().min(1, 'sourceId is required'),
        note: z.string().max(1000).optional(),
      })
    )

    const collection = await db.researchCollection.findFirst({
      where: { id, userId: user.id },
      select: { id: true },
    })
    if (!collection) {
      return fail('Collection not found', 404, 'NOT_FOUND')
    }

    const source = await db.researchSource.findFirst({
      where: { id: body.sourceId, status: 'PUBLISHED' },
      select: { id: true, title: true },
    })
    if (!source) {
      return fail('Source not found', 404, 'NOT_FOUND')
    }

    const existing = await db.researchCollectionItem.findUnique({
      where: {
        collectionId_sourceId: {
          collectionId: collection.id,
          sourceId: body.sourceId,
        },
      },
    })

    const item = await db.researchCollectionItem.upsert({
      where: {
        collectionId_sourceId: {
          collectionId: collection.id,
          sourceId: body.sourceId,
        },
      },
      update: { note: body.note?.trim() || null },
      create: {
        collectionId: collection.id,
        sourceId: body.sourceId,
        note: body.note?.trim() || null,
      },
    })

    await db.researchCollection.update({
      where: { id: collection.id },
      data: { updatedAt: new Date() },
    })

    return ok({
      item: {
        id: item.id,
        collectionId: item.collectionId,
        sourceId: item.sourceId,
        note: item.note,
        addedAt: item.addedAt,
      },
      alreadySaved: Boolean(existing),
      sourceTitle: source.title,
    })
  })
}

export async function DELETE(request: Request, context: RouteContext) {
  const { id } = await context.params
  return withUser(async (user) => {
    const url = new URL(request.url)
    const sourceId = (url.searchParams.get('sourceId') ?? '').trim()
    if (!sourceId) {
      return fail('sourceId query parameter is required', 422, 'VALIDATION_ERROR')
    }

    const collection = await db.researchCollection.findFirst({
      where: { id, userId: user.id },
      select: { id: true },
    })
    if (!collection) {
      return fail('Collection not found', 404, 'NOT_FOUND')
    }

    const item = await db.researchCollectionItem.findUnique({
      where: {
        collectionId_sourceId: {
          collectionId: collection.id,
          sourceId,
        },
      },
    })
    if (!item) {
      return fail('Source is not in this collection', 404, 'NOT_FOUND')
    }

    await db.researchCollectionItem.delete({ where: { id: item.id } })
    await db.researchCollection.update({
      where: { id: collection.id },
      data: { updatedAt: new Date() },
    })

    return ok({ deleted: true })
  })
}
