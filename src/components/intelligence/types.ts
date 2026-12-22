// Shared types for the Kala Intelligence workspace UI.

export type ModeKey =
  | 'ASSISTANT'
  | 'SUMMARIZE'
  | 'CLAUSES'
  | 'COMPARE'
  | 'CHRONOLOGY'
  | 'ARGUMENTS'
  | 'NOTICE'

export interface ChatMessage {
  id: string
  role: 'USER' | 'ASSISTANT' | 'SYSTEM'
  content: string
  createdAt: string
}

export interface ConversationSummary {
  id: string
  title: string
  mode: string
  createdAt: string
  updatedAt: string
  messageCount: number
}

export interface AiUsageSummary {
  used: number
  limit: number
  planName: string
  planKey: string
}

export interface ChatResponse {
  conversationId: string
  userMessage: ChatMessage
  assistantMessage: ChatMessage
  usage: { used: number; limit: number }
}

export interface ToolResponse {
  content: string
  usage: { used: number; limit: number }
}

export interface ToolRunResult {
  tool: ModeKey
  content: string
  completedAt: string
}

export interface ToolRunPayload {
  input: string
  input2?: string
  jurisdiction?: string
}
