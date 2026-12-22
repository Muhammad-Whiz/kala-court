// ZAI implementation of the Kala Intelligence provider contract.
// Server-side only. Errors are wrapped with honest, actionable messages:
// we never fabricate a fallback answer when the provider fails.

import ZAI from 'z-ai-web-dev-sdk'
import type { AiProvider, AiProviderMessage, AiProviderResult } from './provider'

interface ZaiChatResponse {
  choices?: Array<{
    message?: { content?: string | null } | null
  }>
  usage?: { total_tokens?: number }
}

const EMPTY_RESPONSE_MESSAGE =
  'Kala Intelligence received an empty response from the AI provider. Please try again.'

export class ZaiProvider implements AiProvider {
  readonly name = 'zai'

  async complete(
    messages: AiProviderMessage[],
    opts?: { maxTokens?: number }
  ): Promise<AiProviderResult> {
    if (!messages.length) {
      throw new Error('Kala Intelligence was called without any messages to process.')
    }

    try {
      const zai = await ZAI.create()
      const completion = (await zai.chat.completions.create({
        messages,
        ...(opts?.maxTokens ? { max_tokens: opts.maxTokens } : {}),
      })) as ZaiChatResponse

      const content = completion.choices?.[0]?.message?.content ?? ''
      if (!content.trim()) {
        throw new Error(EMPTY_RESPONSE_MESSAGE)
      }

      return { content, tokensUsed: completion.usage?.total_tokens }
    } catch (error) {
      if (error instanceof Error && error.message === EMPTY_RESPONSE_MESSAGE) {
        throw error
      }
      const detail = error instanceof Error ? error.message : String(error)
      throw new Error(
        `Kala Intelligence could not complete this request. The AI provider reported: ${detail}`
      )
    }
  }
}
