'use client'

import * as React from 'react'
import { BrainCircuit, Loader2, Send, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { MarkdownContent, SourcesPanel, splitSources } from './markdown'
import type { ChatMessage } from './types'

const MAX_MESSAGE_LENGTH = 6000

const SUGGESTIONS = [
  'What is the difference between a civil suit and a criminal complaint?',
  'What should I check before signing a tenancy agreement?',
  'How does bail work after an arrest in Pakistan?',
]

interface ChatPanelProps {
  messages: ChatMessage[]
  loading: boolean
  sending: boolean
  quotaExceeded: boolean
  onSend: (message: string) => Promise<void>
}

export function ChatPanel({ messages, loading, sending, quotaExceeded, onSend }: ChatPanelProps) {
  const [input, setInput] = React.useState('')
  const scrollRef = React.useRef<HTMLDivElement>(null)

  const canSend = input.trim().length > 0 && !sending && !quotaExceeded

  React.useEffect(() => {
    const node = scrollRef.current
    if (node) {
      node.scrollTo({ top: node.scrollHeight, behavior: 'smooth' })
    }
  }, [messages.length, sending])

  async function submit() {
    const message = input.trim()
    if (!message || sending || quotaExceeded) return
    setInput('')
    await onSend(message)
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void submit()
    }
  }

  return (
    <div className="kc-card flex h-full min-h-0 flex-col overflow-hidden rounded-2xl">
      <div
        ref={scrollRef}
        className="scroll-slim min-h-0 flex-1 overflow-y-auto px-4 py-5 md:px-6"
        aria-label="Conversation thread"
        role="log"
        aria-live="polite"
      >
        {loading ? (
          <div className="flex flex-col gap-4">
            <Skeleton className="h-14 w-2/3 rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-8 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gold-tint">
              <BrainCircuit className="h-5 w-5 text-gold" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-display text-lg text-ink">Ask a legal question</h2>
            <p className="mt-1.5 max-w-[52ch] text-sm leading-relaxed text-ink-secondary">
              Kala Intelligence answers with legal information, never legal advice. It states the
              jurisdiction it is describing and closes every answer with its sources and
              limitations. It will say plainly when it cannot verify something.
            </p>
            <div className="mt-5 flex flex-col items-center gap-2">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setInput(suggestion)}
                  className="kc-transition rounded-full border border-hairline bg-elevated px-3.5 py-1.5 text-[12.5px] text-ink-secondary hover:border-gold/60 hover:bg-gold-tint hover:text-ink"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {messages.map((message) => {
              if (message.role === 'USER') {
                return (
                  <div key={message.id} className="flex justify-end">
                    <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-surface px-4 py-3 text-sm leading-relaxed text-ink">
                      {message.content}
                    </div>
                  </div>
                )
              }
              if (message.role === 'SYSTEM') {
                return null
              }
              const { main, sources } = splitSources(message.content)
              return (
                <div key={message.id} className="rounded-2xl border border-hairline bg-elevated p-5">
                  <MarkdownContent content={main} />
                  {sources ? <SourcesPanel sources={sources} /> : null}
                </div>
              )
            })}
            {sending ? (
              <div className="rounded-2xl border border-hairline bg-elevated p-5" aria-label="Kala Intelligence is preparing an answer">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-gold [animation-delay:0ms]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-gold [animation-delay:150ms]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-gold [animation-delay:300ms]" />
                </div>
                <p className="mt-2.5 text-[13px] text-ink-tertiary">
                  Kala Intelligence is preparing an answer. This usually takes a few seconds.
                </p>
              </div>
            ) : null}
          </div>
        )}
      </div>

      <div className="border-t border-hairline bg-elevated px-4 py-3 md:px-6">
        <div
          className="mb-2.5 flex items-start gap-2 rounded-lg border border-hairline bg-pending-tint px-3 py-2"
          role="note"
        >
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pending" aria-hidden="true" />
          <p className="text-[12px] leading-relaxed text-ink-secondary">
            Kala Intelligence provides legal information, not legal advice. It can make mistakes.
            Verify every source and consult a licensed lawyer for advice on your matter.
          </p>
        </div>

        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <label htmlFor="kala-composer" className="sr-only">
              Your legal question
            </label>
            <textarea
              id="kala-composer"
              value={input}
              onChange={(event) => setInput(event.target.value.slice(0, MAX_MESSAGE_LENGTH))}
              onKeyDown={handleKeyDown}
              rows={2}
              placeholder={
                quotaExceeded
                  ? 'Monthly AI quota reached. Upgrade your plan to continue.'
                  : 'Type your legal question. Press Enter to send, Shift plus Enter for a new line.'
              }
              disabled={quotaExceeded || sending}
              className={cn(
                'w-full resize-none rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink-tertiary',
                'focus:border-gold/60 focus:outline-none focus:ring-2 focus:ring-gold/20',
                'disabled:cursor-not-allowed disabled:opacity-60'
              )}
            />
          </div>
          <Button
            onClick={() => void submit()}
            disabled={!canSend}
            className="h-10 shrink-0 rounded-xl bg-dark-canvas px-4 font-medium text-gold-bright hover:bg-dark-surface disabled:opacity-50"
            aria-label="Send message"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            Send
          </Button>
        </div>

        <div className="mt-1.5 flex items-center justify-between gap-3">
          <p className="text-[11px] text-ink-tertiary" aria-live="polite">
            {quotaExceeded
              ? 'You have used every AI query in your plan for this month.'
              : 'Answers are generated from AI and may be incomplete. Verify before relying on them.'}
          </p>
          <p className="tnum shrink-0 text-[11px] text-ink-tertiary">
            {input.length} / {MAX_MESSAGE_LENGTH}
          </p>
        </div>
      </div>
    </div>
  )
}
