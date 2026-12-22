'use client'

import * as React from 'react'
import { PanelLeft } from 'lucide-react'
import { PageHeader } from '@/components/kala/page-header'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { apiGet, apiPost, apiDelete, ApiError } from '@/lib/api-client'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { ChatPanel } from './chat-panel'
import { ConversationSidebar } from './conversation-sidebar'
import { MODE_CONFIGS, modeConfig } from './mode-config'
import { ToolPanel } from './tool-panel'
import type {
  AiUsageSummary,
  ChatResponse,
  ChatMessage,
  ConversationSummary,
  ModeKey,
  ToolResponse,
  ToolRunPayload,
  ToolRunResult,
} from './types'

export function IntelligenceWorkspace() {
  const [conversations, setConversations] = React.useState<ConversationSummary[]>([])
  const [conversationsLoading, setConversationsLoading] = React.useState(true)
  const [activeId, setActiveId] = React.useState<string | null>(null)
  const [messages, setMessages] = React.useState<ChatMessage[]>([])
  const [messagesLoading, setMessagesLoading] = React.useState(false)
  const [modeKey, setModeKey] = React.useState<ModeKey>('ASSISTANT')
  const [sending, setSending] = React.useState(false)
  const [running, setRunning] = React.useState(false)
  const [usage, setUsage] = React.useState<AiUsageSummary | null>(null)
  const [results, setResults] = React.useState<Partial<Record<ModeKey, ToolRunResult>>>({})
  const [sheetOpen, setSheetOpen] = React.useState(false)
  const { toast } = useToast()

  const loadConversations = React.useCallback(async () => {
    try {
      const data = await apiGet<{ conversations: ConversationSummary[] }>(
        '/api/ai/conversations'
      )
      setConversations(data.conversations)
    } catch (error) {
      console.error(error)
    }
  }, [])

  const loadUsage = React.useCallback(async () => {
    try {
      const data = await apiGet<AiUsageSummary>('/api/ai/usage')
      setUsage(data)
    } catch (error) {
      console.error(error)
    }
  }, [])

  React.useEffect(() => {
    void (async () => {
      await Promise.all([loadConversations(), loadUsage()])
      setConversationsLoading(false)
    })()
  }, [loadConversations, loadUsage])

  function handleAiError(error: unknown, fallback: string) {
    const message = error instanceof ApiError ? error.message : fallback
    toast({
      title: 'Kala Intelligence',
      description: message,
      variant: 'destructive',
    })
    if (error instanceof ApiError && error.code === 'QUOTA_EXCEEDED') {
      void loadUsage()
    }
  }

  async function selectConversation(id: string) {
    setSheetOpen(false)
    if (id === activeId) {
      setModeKey('ASSISTANT')
      return
    }
    setActiveId(id)
    setModeKey('ASSISTANT')
    setMessagesLoading(true)
    try {
      const data = await apiGet<{ conversation: ConversationSummary; messages: ChatMessage[] }>(
        `/api/ai/conversations/${id}`
      )
      setMessages(data.messages)
    } catch (error) {
      setActiveId(null)
      setMessages([])
      handleAiError(error, 'That conversation could not be opened.')
    } finally {
      setMessagesLoading(false)
    }
  }

  function startNewConversation() {
    setSheetOpen(false)
    setActiveId(null)
    setMessages([])
    setModeKey('ASSISTANT')
  }

  async function deleteConversation(id: string) {
    try {
      await apiDelete(`/api/ai/conversations/${id}`)
      setConversations((prev) => prev.filter((conversation) => conversation.id !== id))
      if (activeId === id) {
        setActiveId(null)
        setMessages([])
      }
      toast({ title: 'Conversation deleted' })
    } catch (error) {
      handleAiError(error, 'The conversation could not be deleted.')
    }
  }

  async function sendChatMessage(message: string) {
    setSending(true)
    try {
      const data = await apiPost<ChatResponse>('/api/ai/chat', {
        conversationId: activeId ?? undefined,
        message,
        mode: 'ASSISTANT',
      })
      setActiveId(data.conversationId)
      setMessages((prev) => [...prev, data.userMessage, data.assistantMessage])
      setUsage((prev) =>
        prev ? { ...prev, used: data.usage.used, limit: data.usage.limit } : prev
      )
      void loadConversations()
    } catch (error) {
      handleAiError(
        error,
        'Your question could not be answered right now. Please try again.'
      )
    } finally {
      setSending(false)
    }
  }

  async function runTool(payload: ToolRunPayload) {
    if (!modeKey || modeKey === 'ASSISTANT') return
    setRunning(true)
    try {
      const data = await apiPost<ToolResponse>('/api/ai/tools', {
        tool: modeKey,
        input: payload.input,
        ...(payload.input2 ? { input2: payload.input2 } : {}),
        ...(payload.jurisdiction ? { jurisdiction: payload.jurisdiction } : {}),
      })
      setResults((prev) => ({
        ...prev,
        [modeKey]: {
          tool: modeKey,
          content: data.content,
          completedAt: new Date().toISOString(),
        },
      }))
      setUsage((prev) =>
        prev ? { ...prev, used: data.usage.used, limit: data.usage.limit } : prev
      )
    } catch (error) {
      handleAiError(error, 'The tool could not complete this request. Please try again.')
    } finally {
      setRunning(false)
    }
  }

  const mode = modeConfig(modeKey) ?? MODE_CONFIGS[0]
  const quotaExceeded = usage ? usage.used >= usage.limit : false

  const sidebar = (
    <ConversationSidebar
      conversations={conversations}
      loading={conversationsLoading}
      activeId={activeId}
      usage={usage}
      onSelect={(id) => void selectConversation(id)}
      onNew={startNewConversation}
      onDelete={deleteConversation}
    />
  )

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow="Kala Intelligence"
        title="Legal intelligence workspace"
        description="Ask legal questions and run document tools built for careful, source-first answers. Kala Intelligence provides legal information, not legal advice."
        actions={
          <Button
            variant="outline"
            onClick={() => setSheetOpen(true)}
            className="rounded-xl border-hairline bg-elevated lg:hidden"
          >
            <PanelLeft className="h-4 w-4 text-gold" aria-hidden="true" />
            Conversations
          </Button>
        }
      />

      <div className="flex items-start gap-5">
        <aside
          className="sticky top-[5.5rem] hidden h-[calc(100vh-8.5rem)] w-72 shrink-0 lg:block"
          aria-label="Conversations and quota"
        >
          {sidebar}
        </aside>

        <section className="flex min-w-0 flex-1 flex-col gap-4">
          <div
            className="flex flex-wrap items-center gap-2"
            role="tablist"
            aria-label="Kala Intelligence modes"
          >
            {MODE_CONFIGS.map((config) => {
              const Icon = config.icon
              const active = config.key === modeKey
              return (
                <button
                  key={config.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setModeKey(config.key)}
                  className={cn(
                    'kc-transition flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium',
                    active
                      ? 'border-dark-canvas bg-dark-canvas text-gold-bright'
                      : 'border-hairline bg-elevated text-ink-secondary hover:border-hairline-strong hover:text-ink'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {config.label}
                </button>
              )
            })}
          </div>

          {mode.isChat ? (
            <div className="h-[calc(100vh-19rem)] min-h-[520px]">
              <ChatPanel
                messages={messages}
                loading={messagesLoading}
                sending={sending}
                quotaExceeded={quotaExceeded}
                onSend={sendChatMessage}
              />
            </div>
          ) : (
            <ToolPanel
              key={mode.key}
              mode={mode}
              running={running}
              result={results[mode.key] ?? null}
              quotaExceeded={quotaExceeded}
              onRun={runTool}
            />
          )}
        </section>
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="left" className="w-80 border-hairline bg-canvas p-4">
          <SheetHeader className="p-0 pb-3 text-left">
            <SheetTitle className="font-display text-base text-ink">Conversations</SheetTitle>
          </SheetHeader>
          {sidebar}
        </SheetContent>
      </Sheet>
    </div>
  )
}
