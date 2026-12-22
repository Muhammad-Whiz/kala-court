// Kala Intelligence AI provider abstraction.
// Server-side only: never import this module (or anything under src/lib/ai)
// from client components.

import { ZaiProvider } from './zai'

export interface AiProviderMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface AiProviderResult {
  content: string
  tokensUsed?: number
}

export interface AiProvider {
  name: string
  complete(
    messages: AiProviderMessage[],
    opts?: { maxTokens?: number }
  ): Promise<AiProviderResult>
}

export function getAiProvider(): AiProvider {
  const key = (process.env.AI_PROVIDER ?? 'zai').trim().toLowerCase()
  if (key === 'zai') {
    return new ZaiProvider()
  }
  throw new Error('No AI provider configured')
}
