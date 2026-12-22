'use client'

import * as React from 'react'
import { Check, Copy, Download, FileText, Loader2 } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { copyTextToClipboard, downloadTextFile } from './clipboard'
import { MarkdownContent, SourcesPanel, splitSources } from './markdown'
import type { ModeConfig } from './mode-config'
import type { ToolRunPayload, ToolRunResult } from './types'

const MAX_INPUT_LENGTH = 20000

interface ToolPanelProps {
  mode: ModeConfig
  running: boolean
  result: ToolRunResult | null
  quotaExceeded: boolean
  onRun: (payload: ToolRunPayload) => Promise<void>
}

export function ToolPanel({ mode, running, result, quotaExceeded, onRun }: ToolPanelProps) {
  const [input, setInput] = React.useState('')
  const [input2, setInput2] = React.useState('')
  const [jurisdiction, setJurisdiction] = React.useState('')
  const [copied, setCopied] = React.useState(false)
  const { toast } = useToast()

  const Icon = mode.icon
  const isCompare = mode.key === 'COMPARE'
  const inputReady = input.trim().length >= 10
  const secondReady = !isCompare || input2.trim().length >= 10
  const canRun = inputReady && secondReady && !running && !quotaExceeded

  async function submit() {
    if (!canRun) return
    await onRun({
      input: input.trim(),
      ...(isCompare ? { input2: input2.trim() } : {}),
      ...(jurisdiction.trim() ? { jurisdiction: jurisdiction.trim() } : {}),
    })
  }

  async function copyResult() {
    if (!result) return
    const succeeded = await copyTextToClipboard(result.content)
    if (succeeded) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
      toast({ title: 'Copied', description: 'Result copied to your clipboard.' })
    } else {
      toast({ title: 'Copy failed', description: 'Your browser blocked clipboard access.', variant: 'destructive' })
    }
  }

  function downloadResult() {
    if (!result) return
    const stamp = new Date().toISOString().slice(0, 10)
    downloadTextFile(result.content, `kala-${mode.key.toLowerCase()}-${stamp}.md`)
    toast({ title: 'Download started', description: 'The result was saved as a markdown file.' })
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="kc-card rounded-2xl p-5 md:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold-tint">
            <Icon className="h-4.5 w-4.5 text-gold" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-[17px] text-ink">{mode.label}</h2>
            <p className="mt-0.5 text-[13px] leading-relaxed text-ink-secondary">{mode.hint}</p>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-4">
          <div>
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <label htmlFor={`${mode.key}-input`} className="text-[13px] font-medium text-ink">
                {mode.inputLabel}
              </label>
              <span className="tnum text-[11px] text-ink-tertiary">
                {input.length} / {MAX_INPUT_LENGTH}
              </span>
            </div>
            <textarea
              id={`${mode.key}-input`}
              value={input}
              onChange={(event) => setInput(event.target.value.slice(0, MAX_INPUT_LENGTH))}
              rows={isCompare ? 5 : 7}
              placeholder={mode.inputPlaceholder}
              disabled={running || quotaExceeded}
              className={cn(
                'w-full resize-y rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink-tertiary',
                'focus:border-gold/60 focus:outline-none focus:ring-2 focus:ring-gold/20',
                'disabled:cursor-not-allowed disabled:opacity-60'
              )}
            />
            {input.trim().length > 0 && input.trim().length < 10 ? (
              <p className="mt-1 text-[11px] text-ink-tertiary">
                Add at least 10 characters so the tool has something to work with.
              </p>
            ) : null}
          </div>

          {isCompare ? (
            <div>
              <div className="mb-1.5 flex items-baseline justify-between gap-3">
                <label htmlFor={`${mode.key}-input2`} className="text-[13px] font-medium text-ink">
                  {mode.secondInputLabel}
                </label>
                <span className="tnum text-[11px] text-ink-tertiary">
                  {input2.length} / {MAX_INPUT_LENGTH}
                </span>
              </div>
              <textarea
                id={`${mode.key}-input2`}
                value={input2}
                onChange={(event) => setInput2(event.target.value.slice(0, MAX_INPUT_LENGTH))}
                rows={5}
                placeholder={mode.secondInputPlaceholder}
                disabled={running || quotaExceeded}
                className={cn(
                  'w-full resize-y rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink-tertiary',
                  'focus:border-gold/60 focus:outline-none focus:ring-2 focus:ring-gold/20',
                  'disabled:cursor-not-allowed disabled:opacity-60'
                )}
              />
            </div>
          ) : null}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <label htmlFor={`${mode.key}-jurisdiction`} className="mb-1.5 block text-[13px] font-medium text-ink">
                Jurisdiction <span className="font-normal text-ink-tertiary">(optional)</span>
              </label>
              <Input
                id={`${mode.key}-jurisdiction`}
                value={jurisdiction}
                onChange={(event) => setJurisdiction(event.target.value.slice(0, 100))}
                placeholder="For example: Pakistan"
                disabled={running || quotaExceeded}
                className="rounded-xl border-hairline bg-canvas"
                maxLength={100}
              />
            </div>
            <Button
              onClick={() => void submit()}
              disabled={!canRun}
              className="h-10 shrink-0 rounded-xl bg-dark-canvas px-4 font-medium text-gold-bright hover:bg-dark-surface disabled:opacity-50"
            >
              {running ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Icon className="h-4 w-4" aria-hidden="true" />
              )}
              {running ? 'Working' : mode.submitLabel}
            </Button>
          </div>

          {quotaExceeded ? (
            <p className="text-[12px] leading-relaxed text-crimson" role="alert">
              You have used every AI query in your plan for this month. Upgrade your plan to run
              more tools.
            </p>
          ) : (
            <p className="text-[11.5px] leading-relaxed text-ink-tertiary">
              Each run uses one AI query from your monthly quota. Results are shown once and are
              not saved as conversations, so copy or download anything you want to keep.
            </p>
          )}
        </div>
      </div>

      {running ? (
        <div className="kc-card flex items-center gap-3 rounded-2xl p-5" aria-label="Tool is running">
          <Loader2 className="h-4 w-4 animate-spin text-gold" aria-hidden="true" />
          <p className="text-[13px] text-ink-tertiary">
            Kala Intelligence is working on your {mode.label.toLowerCase()} request. This usually
            takes a few seconds.
          </p>
        </div>
      ) : null}

      {result && !running ? (
        <div className="kc-card overflow-hidden rounded-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-5 py-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-gold" aria-hidden="true" />
              <h3 className="text-[13px] font-semibold text-ink">Result</h3>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => void copyResult()}
                className="rounded-lg border-hairline text-ink-secondary hover:text-ink"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-verified" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Copy
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={downloadResult}
                className="rounded-lg border-hairline text-ink-secondary hover:text-ink"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download .md
              </Button>
            </div>
          </div>
          <div className="scroll-slim max-h-[65vh] overflow-y-auto px-5 py-4">
            {(() => {
              const { main, sources } = splitSources(result.content)
              return (
                <>
                  <MarkdownContent content={main} />
                  {sources ? <SourcesPanel sources={sources} /> : null}
                </>
              )
            })()}
          </div>
        </div>
      ) : null}
    </div>
  )
}
