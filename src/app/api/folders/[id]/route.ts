import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, withUser, parseBody, clientMeta } from '@/lib/api'
import { audit } from '@/lib/audit'

const patchSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  parentId: z.string().min(1).nullable().optional(),
})

// ---------------------------------------------------------------------------
// PATCH /api/folders/[id]: rename or re-parent. Owner only. Re-parenting
// rejects cycles: a folder cannot be moved inside one of its own children.
// ---------------------------------------------------------------------------

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withUser(async (user) => {
    const { id } = await params
    const existing = await db.folder.findUnique({
      where: { id },
      select: { id: true, ownerId: true, name: true },
    })
    if (!existing || existing.ownerId !== user.id) {
      return fail('Folder not found', 404, 'NOT_FOUND')
    }

    const body = await parseBody(request, patchSchema)

    if (body.parentId) {
      if (body.parentId === id) {
        return fail('A folder cannot be its own parent', 422, 'VALIDATION_ERROR')
      }
      const parent = await db.folder.findUnique({
        where: { id: body.parentId },
        select: { id: true, ownerId: true },
      })
      if (!parent || parent.ownerId !== user.id) {
        return fail('Parent folder not found', 404, 'NOT_FOUND')
      }
      // Walk up the chain from the new parent. If we reach the folder being
      // moved, the move would create a cycle.
      const seen = new Set<string>()
      let cursor: string | null = body.parentId
      while (cursor) {
        if (cursor === id) {
          return fail(
            'A folder cannot be moved inside one of its own subfolders',
            422,
            'VALIDATION_ERROR'
          )
        }
        if (seen.has(cursor)) break
        seen.add(cursor)
        const step: { parentId: string | null } | null = await db.folder.findUnique({
          where: { id: cursor },
          select: { parentId: true },
        })
        cursor = step?.parentId ?? null
      }
    }

    const folder = await db.folder.update({
      where: { id },
      data: {
        name: body.name?.trim() || undefined,
        parentId: body.parentId === undefined ? undefined : body.parentId,
      },
      select: {
        id: true,
        name: true,
        parentId: true,
        matterId: true,
        updatedAt: true,
      },
    })

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'vault.folder_update',
      entity: 'Folder',
      entityId: id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: { fields: Object.keys(body), name: folder.name },
    })

    return ok({ folder })
  })
}

// ---------------------------------------------------------------------------
// DELETE /api/folders/[id]: documents move to the root (folderId null) and
// nested folders are re-parented to the deleted folder's parent.
// ---------------------------------------------------------------------------

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withUser(async (user) => {
    const { id } = await params
    const existing = await db.folder.findUnique({
      where: { id },
      select: { id: true, ownerId: true, name: true, parentId: true },
    })
    if (!existing || existing.ownerId !== user.id) {
      return fail('Folder not found', 404, 'NOT_FOUND')
    }

    await db.$transaction([
      db.document.updateMany({
        where: { folderId: id },
        data: { folderId: null },
      }),
      db.folder.updateMany({
        where: { parentId: id },
        data: { parentId: existing.parentId },
      }),
      db.folder.delete({ where: { id } }),
    ])

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'vault.folder_delete',
      entity: 'Folder',
      entityId: id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: { name: existing.name },
    })

    return ok({ deleted: true })
  })
}
