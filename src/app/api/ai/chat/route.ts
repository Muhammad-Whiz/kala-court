import { z } from 'zod'
import { clientMeta, fail, ok, parseBody, withUser } from '@/lib/api'
import { audit } from '@/lib/audit'
import { db } from '@/lib/db'
import { checkQuota, getEntitlements } from '@/lib/entitlements'
import { getAiProvider } from '@/lib/ai/provider'
import { CHAT_MODES, systemPrompts } from '@/lib/ai/prompts'
import { AI_ACTIONS } from '@/lib/constants'

const chatSchema = z.object({
  conversationId: z.string().min(1).optional(),
  message: z
    .string()
    .min(1, 'Message is required')
    .max(6000, 'Message must be 6000 characters or fewer'),
  mode: z.enum(CHAT_MODES).default('ASSISTANT'),
})

const CONTEXT_MESSAGES = 12

function titleFromMessage(message: string): string {
  const words = message.trim().split(/\s+/).slice(0, 10).join(' ')
  if (!words) return 'New conversation'
  return words.length > 60 ? `${words.slice(0, 57).trimEnd()}...` : words
}

export async function POST(request: Request) {
  return withUser(async (user) => {
    const body = await parseBody(request, chatSchema)
    const message = body.message.trim()
    if (!message) {
      return fail('Message cannot be empty', 422, 'VALIDATION_ERROR')
    }

    const entitlements = await getEntitlements(user.id)
    const quota = checkQuota(entitlements, 'aiQueries')
    if (!quota.allowed) {
      return fail(
        quota.reason ?? 'You have reached your monthly AI query limit.',
        403,
        'QUOTA_EXCEEDED'
      )
    }

    // Load the conversation when provided, otherwise create a new one titled
    // from the first words of the message.
    let conversationId: string
    if (body.conversationId) {
      const existing = await db.aiConversation.findFirst({
        where: { id: body.conversationId, userId: user.id },
        select: { id: true },
      })
      if (!existing) {
        return fail('Conversation not found', 404, 'NOT_FOUND')
      }
      conversationId = existing.id
    } else {
      const created = await db.aiConversation.create({
        data: {
          userId: user.id,
          title: titleFromMessage(message),
          mode: body.mode,
        },
        select: { id: true },
      })
      conversationId = created.id
    }

    // Keep the conversation mode in sync with the latest question.
    await db.aiConversation.update({
      where: { id: conversationId },
      data: { mode: body.mode },
    })

    // Last 12 messages provide the conversational context, oldest first.
    const history = await db.aiMessage.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'desc' },
      take: CONTEXT_MESSAGES,
      select: { role: true, content: true },
    })
    history.reverse()

    const provider = getAiProvider()
    const completion = await provider.complete([
      { role: 'system', content: systemPrompts[body.mode] },
      ...history.map((entry) => ({
        role:
          entry.role === 'USER'
            ? ('user' as const)
            : entry.role === 'ASSISTANT'
              ? ('assistant' as const)
              : ('system' as const),
        content: entry.content,
      })),
      { role: 'user', content: message },
    ])

    const userMessage = await db.aiMessage.create({
      data: {
        conversationId,
        role: 'USER',
        content: message,
      },
    })

    const assistantMessage = await db.aiMessage.create({
      data: {
        conversationId,
        role: 'ASSISTANT',
        content: completion.content,
        citations: null,
        tokensUsed: completion.tokensUsed ?? 0,
      },
    })

    await db.aiUsage.create({
      data: {
        userId: user.id,
        action: AI_ACTIONS.CHAT,
        tokensUsed: completion.tokensUsed ?? 0,
      },
    })

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'ai.chat',
      entity: 'AiConversation',
      entityId: conversationId,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: { mode: body.mode, tokensUsed: completion.tokensUsed ?? 0 },
    })

    return ok({
      conversationId,
      userMessage,
      assistantMessage,
      usage: {
        used: entitlements.usage.aiQueriesThisMonth + 1,
        limit: entitlements.limits.aiQueriesPerMonth,
      },
    })
  })
}
