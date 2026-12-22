import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, withUser, parseBody, clientMeta } from '@/lib/api'
import { audit } from '@/lib/audit'
import { matterAccessFilter } from '../documents/access'

// ---------------------------------------------------------------------------
// GET /api/folders: the caller's folder tree with document counts, plus the
// list of matters the caller can reach (used by folder and upload forms so
// this module stays self-contained).
// ---------------------------------------------------------------------------

export async function GET() {
  return withUser(async (user) => {
    const [folders, matters] = await Promise.all([
      db.folder.findMany({
        where: { ownerId: user.id },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          name: true,
          parentId: true,
          matterId: true,
          createdAt: true,
          updatedAt: true,
          matter: { select: { id: true, title: true, reference: true } },
          _count: {
            select: { documents: { where: { ownerId: user.id } } },
          },
        },
      }),
      db.matter.findMany({
        where: { AND: [matterAccessFilter(user.id), { status: { not: 'ARCHIVED' } }] },
        orderBy: { updatedAt: 'desc' },
        select: { id: true, title: true, reference: true, status: true },
        take: 100,
      }),
    ])

    return ok({
      folders: folders.map((folder) => ({
        id: folder.id,
        name: folder.name,
        parentId: folder.parentId,
        matterId: folder.matterId,
        createdAt: folder.createdAt,
        updatedAt: folder.updatedAt,
        matter: folder.matter,
        documentCount: folder._count.documents,
      })),
      matters,
    })
  })
}

// ---------------------------------------------------------------------------
// POST /api/folders {name, parentId?, matterId?}
// ---------------------------------------------------------------------------

const createSchema = z.object({
  name: z.string().min(1).max(120),
  parentId: z.string().min(1).nullable().optional(),
  matterId: z.string().min(1).nullable().optional(),
})

export async function POST(request: Request) {
  return withUser(async (user) => {
    const body = await parseBody(request, createSchema)

    if (body.parentId) {
      const parent = await db.folder.findUnique({
        where: { id: body.parentId },
        select: { id: true, ownerId: true },
      })
      if (!parent || parent.ownerId !== user.id) {
        return fail('Parent folder not found', 404, 'NOT_FOUND')
      }
    }

    if (body.matterId) {
      const allowed = await isReachableMatter(user.id, body.matterId)
      if (!allowed) {
        return fail('You do not have access to this matter', 403, 'FORBIDDEN')
      }
    }

    const folder = await db.folder.create({
      data: {
        ownerId: user.id,
        name: body.name.trim(),
        parentId: body.parentId ?? null,
        matterId: body.matterId ?? null,
      },
      select: {
        id: true,
        name: true,
        parentId: true,
        matterId: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'vault.folder_create',
      entity: 'Folder',
      entityId: folder.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: { name: folder.name, parentId: folder.parentId },
    })

    return ok({ folder: { ...folder, documentCount: 0 } }, 201)
  })
}

async function isReachableMatter(userId: string, matterId: string): Promise<boolean> {
  const matter = await db.matter.findUnique({
    where: { id: matterId },
    select: { clientId: true, lawyerId: true },
  })
  if (!matter) return false
  if (matter.clientId === userId || matter.lawyerId === userId) return true
  const participant = await db.matterParticipant.findUnique({
    where: { matterId_userId: { matterId, userId } },
    select: { id: true },
  })
  return Boolean(participant)
}
