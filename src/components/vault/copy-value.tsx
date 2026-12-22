'use client'

import * as React from 'react'
import { Check, Copy } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'

// Small clipboard affordance used for hashes and share links. No polling, no
// magic: copy what is shown, confirm with a check mark briefly.

export function CopyButton({
  value,
  label = 'Copy to clipboard',
  className,
}: {
  value: string
  label?: string
  className?: string
}) {
  const { toast } = useToast()
  const [copied, setCopied] = React.useState(false)

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      toast({ title: 'Copy failed', description: 'Your browser blocked clipboard access.', variant: 'destructive' })
    }
  }

  return (
    <button
      type="button"
      onClick={onCopy}
      title={label}
      aria-label={label}
      className={cn(
        'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-hairline bg-elevated text-ink-secondary kc-transition hover:border-hairline-strong hover:text-ink',
        className
      )}
    >
      {copied ? <Check className="h-3.5 w-3.5 text-verified" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  )
}

// Full SHA-256 fingerprint in a monospace block with a copy control.
export function HashBlock({ hash, className }: { hash: string; className?: string }) {
  return (
    <div className={cn('flex items-start gap-2', className)}>
      <code className="min-w-0 flex-1 break-all rounded-lg border border-hairline bg-surface px-3 py-2 font-mono text-xs leading-relaxed text-ink">
        {hash}
      </code>
      <CopyButton value={hash} label="Copy SHA-256 fingerprint" />
    </div>
  )
}
