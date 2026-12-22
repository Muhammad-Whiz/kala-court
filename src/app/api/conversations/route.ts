// GET  /api/conversations: list my conversations with previews and unread counts.
// POST /api/conversations: start (or return the existing) client-lawyer
// conversation with a user I share a legal relationship with.

import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, withUser, parseBody } from '@/lib/api'
import { audit } from '@/lib/audit'
import {
  hasLegalRelationship,
  resolvePairRoles,
  matterSharedByBoth,
  RELATIONSHIP_REQUIRED_MESSAGE,
} from './relationship'

const createSchema = z.object({
  withUserId: z.string().min(1, 'Pick someone to message.'),
  matterId: z.string().optional().nullable(),
})

export async function GET() {
  return withUser(async (user) => {
    const participations = await db.conversationParticipant.findMany({
      where: { userId: user.id },
      take: 100,
      include: {
        conversation: {
          include: {
            matter: { select: { id: true, reference: true } },
            participants: {
              include: {
                user: { select: { id: true, name: true, role: true } },
              },
            },
            messages: {
              orderBy: { createdAt: 'desc' },
              take: 1,
              select: { body: true, createdAt: true, senderId: true },
            },
          },
        },
      },
    })

    // Newest activity first.
    participations.sort(
      (a, b) => b.conversation.lastMessageAt.getTime() - a.conversation.lastMessageAt.getTime()
    )

    const conversations = await Promise.all(
      participations.map(async (p) => {
        const others = p.conversation.participants.filter((x) => x.userId !== user.id)
        const counterparty = others[0]?.user ?? null
        const lastMessage = p.conversation.messages[0] ?? null

        const unreadCount = await db.message.count({
          where: {
            conversationId: p.conversationId,
            senderId: { not: user.id },
            createdAt: { gt: p.lastReadAt },
          },
        })

        return {
          id: p.conversationId,
          title: p.conversation.matter?.reference ?? counterparty?.name ?? 'Conversation',
          type: p.conversation.type,
          matterId: p.conversation.matter?.id ?? null,
          matterReference: p.conversation.matter?.reference ?? null,
          participants: p.conversation.participants.map((x) => ({
            id: x.userId,
            name: x.user.name,
            role: x.role,
          })),
          counterpartyName: counterparty?.name ?? 'Conversation',
          lastMessage: lastMessage
            ? { body: lastMessage.body, createdAt: lastMessage.createdAt.toISOString(), mine: lastMessage.senderId === user.id }
            : null,
          lastMessageAt: p.conversation.lastMessageAt.toISOString(),
          unreadCount,
        }
      })
    )

    return ok({ conversations })
  })
}

export async function POST(request: Request) {
  return withUser(async (user) => {
    const body = await parseBody(request, createSchema)

    if (body.withUserId === user.id) {
      return fail('You cannot start a conversation with yourself.', 400, 'SELF_NOT_ALLOWED')
    }

    const other = await db.user.findUnique({
      where: { id: body.withUserId },
      select: { id: true, name: true, role: true },
    })
    if (!other) {
      return fail('That user does not exist.', 404, 'NOT_FOUND')
    }

    const related = await hasLegalRelationship(user.id, other.id)
    if (!related) {
      return fail(RELATIONSHIP_REQUIRED_MESSAGE, 403, 'RELATIONSHIP_REQUIRED')
    }

    const roles = resolvePairRoles(user.role, other.role)
    if (!roles) {
      return fail('Pick a client or lawyer counterparty.', 400, 'ROLE_REQUIRED')
    }

    let matterId: string | null = null
    if (body.matterId) {
      const shared = await matterSharedByBoth(body.matterId, user.id, other.id)
      if (!shared) {
        return fail('That matter is not shared between you and this user.', 400, 'MATTER_NOT_SHARED')
      }
      matterId = body.matterId
    }

    // Reuse an existing client-lawyer thread between the two users, with or
    // without a matter attached.
    const existing = await db.conversation.findFirst({
      where: {
        type: 'CLIENT_LAWYER',
        AND: [
          { participants: { some: { userId: user.id } } },
          { participants: { some: { userId: other.id } } },
        ],
      },
      orderBy: { lastMessageAt: 'desc' },
      select: { id: true },
    })
    if (existing) {
      return ok({ id: existing.id, created: false })
    }

    const created = await db.conversation.create({
      data: {
        type: 'CLIENT_LAWYER',
        matterId,
        participants: {
          create: [
            { userId: user.id, role: roles.myParticipantRole },
            { userId: other.id, role: roles.otherParticipantRole },
          ],
        },
      },
      select: { id: true },
    })

    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'conversation.created',
      entity: 'Conversation',
      entityId: created.id,
      metadata: { withUserId: other.id, matterId },
    })

    return ok({ id: created.id, created: true }, 201)
  })
}
