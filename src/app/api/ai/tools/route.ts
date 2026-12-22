import { z } from 'zod'
import { clientMeta, fail, ok, parseBody, withUser } from '@/lib/api'
import { audit } from '@/lib/audit'
import { db } from '@/lib/db'
import { checkQuota, getEntitlements } from '@/lib/entitlements'
import { getAiProvider } from '@/lib/ai/provider'
import { AI_TOOL_ACTIONS, AI_TOOL_KEYS, buildToolUserContent, systemPrompts } from '@/lib/ai/prompts'

const toolsSchema = z.object({
  tool: z.enum(AI_TOOL_KEYS),
  input: z
    .string()
    .min(10, 'Input must be at least 10 characters')
    .max(20000, 'Input must be 20000 characters or fewer'),
  input2: z
    .string()
    .min(10, 'The second document must be at least 10 characters')
    .max(20000, 'The second document must be 20000 characters or fewer')
    .optional(),
  jurisdiction: z.string().max(100).optional(),
})

export async function POST(request: Request) {
  return withUser(async (user) => {
    const body = await parseBody(request, toolsSchema)

    if (body.tool === 'COMPARE' && !body.input2) {
      return fail(
        'Comparing documents requires a second document (input2).',
        422,
        'VALIDATION_ERROR'
      )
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

    const provider = getAiProvider()
    const completion = await provider.complete([
      { role: 'system', content: systemPrompts[body.tool] },
      {
        role: 'user',
        content: buildToolUserContent({
          tool: body.tool,
          input: body.input,
          input2: body.input2,
          jurisdiction: body.jurisdiction,
        }),
      },
    ])

    await db.aiUsage.create({
      data: {
        userId: user.id,
        action: AI_TOOL_ACTIONS[body.tool],
        tokensUsed: completion.tokensUsed ?? 0,
      },
    })

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'ai.tool',
      entity: 'AiToolRun',
      entityId: body.tool,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: {
        tool: body.tool,
        jurisdiction: body.jurisdiction ?? null,
        tokensUsed: completion.tokensUsed ?? 0,
      },
    })

    // Tool results are returned once and are not persisted as conversations.
    return ok({
      content: completion.content,
      usage: {
        used: entitlements.usage.aiQueriesThisMonth + 1,
        limit: entitlements.limits.aiQueriesPerMonth,
      },
    })
  })
}
