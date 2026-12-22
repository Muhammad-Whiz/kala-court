import { z } from 'zod'
import { ok, parseBody, withUser } from '@/lib/api'
import { db } from '@/lib/db'

export async function GET() {
  return withUser(async (user) => {
    const collections = await db.researchCollection.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: 'desc' },
      include: { _count: { select: { items: true } } },
    })

    return ok({
      collections: collections.map((collection) => ({
        id: collection.id,
        name: collection.name,
        description: collection.description,
        isPublic: collection.isPublic,
        createdAt: collection.createdAt,
        updatedAt: collection.updatedAt,
        itemCount: collection._count.items,
      })),
    })
  })
}

export async function POST(request: Request) {
  return withUser(async (user) => {
    const body = await parseBody(
      request,
      z.object({
        name: z
          .string()
          .min(1, 'Collection name is required')
          .max(100, 'Collection name must be 100 characters or fewer'),
        description: z.string().max(500).optional(),
      })
    )

    const collection = await db.researchCollection.create({
      data: {
        userId: user.id,
        name: body.name.trim(),
        description: body.description?.trim() || null,
      },
      include: { _count: { select: { items: true } } },
    })

    return ok({
      collection: {
        id: collection.id,
        name: collection.name,
        description: collection.description,
        isPublic: collection.isPublic,
        createdAt: collection.createdAt,
        updatedAt: collection.updatedAt,
        itemCount: collection._count.items,
      },
    })
  })
}
