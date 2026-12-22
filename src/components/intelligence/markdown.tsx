'use client'

import * as React from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import { Info } from 'lucide-react'
import { cn } from '@/lib/utils'

// Splits an assistant response or tool result into the main body and the
// trailing "Sources and limitations" section, which the UI renders apart.
const SOURCES_HEADING_PATTERN =
  /^[ \t]*(?:#{1,6}[ \t]+)?\**[ \t]*Sources and limitations[ \t]*\**:?[ \t]*$/im

export function splitSources(content: string): { main: string; sources: string | null } {
  const match = content.match(SOURCES_HEADING_PATTERN)
  if (!match || match.index === undefined) {
    return { main: content.trim(), sources: null }
  }
  const main = content.slice(0, match.index).trim()
  const rest = content.slice(match.index + match[0].length).trim()
  return { main, sources: rest.length > 0 ? rest : null }
}

function buildComponents(compact: boolean): Components {
  const bodyText = compact
    ? 'text-[13px] leading-relaxed text-ink-secondary'
    : 'text-sm leading-relaxed text-ink-secondary'
  const headingText = compact
    ? 'text-[13px] font-semibold text-ink'
    : 'font-display text-[15px] font-semibold text-ink'

  return {
    p: ({ children }) => <p className={cn(bodyText, 'mt-2 first:mt-0')}>{children}</p>,
    h1: ({ children }) => <h3 className={cn(headingText, 'mt-4 first:mt-0')}>{children}</h3>,
    h2: ({ children }) => <h3 className={cn(headingText, 'mt-4 first:mt-0')}>{children}</h3>,
    h3: ({ children }) => <h4 className={cn(headingText, 'mt-4 first:mt-0')}>{children}</h4>,
    h4: ({ children }) => <h5 className={cn(headingText, 'mt-4 first:mt-0')}>{children}</h5>,
    ul: ({ children }) => (
      <ul className="mt-2 list-disc space-y-1 pl-5 marker:text-gold first:mt-0">{children}</ul>
    ),
    ol: ({ children }) => (
      <ol className="mt-2 list-decimal space-y-1 pl-5 marker:text-gold first:mt-0">{children}</ol>
    ),
    li: ({ children }) => <li className={bodyText}>{children}</li>,
    strong: ({ children }) => <strong className="font-semibold text-ink">{children}</strong>,
    em: ({ children }) => <em className="italic text-ink-secondary">{children}</em>,
    a: ({ children, href }) => (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-gold underline underline-offset-2 hover:text-gold-hover"
      >
        {children}
      </a>
    ),
    blockquote: ({ children }) => (
      <blockquote className="mt-2 border-l-2 border-gold/50 pl-3 italic text-ink-secondary">
        {children}
      </blockquote>
    ),
    hr: () => <hr className="my-4 border-hairline" />,
    code: ({ children, className }) => (
      <code
        className={cn(
          'rounded bg-surface px-1 py-0.5 font-mono text-[12.5px] text-ink',
          className
        )}
      >
        {children}
      </code>
    ),
    pre: ({ children }) => (
      <pre className="mt-2 overflow-x-auto rounded-xl bg-dark-canvas p-3.5 font-mono text-[12.5px] leading-relaxed text-gold-bright [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-inherit">
        {children}
      </pre>
    ),
  }
}

export function MarkdownContent({
  content,
  compact = false,
  className,
}: {
  content: string
  compact?: boolean
  className?: string
}) {
  const components = React.useMemo(() => buildComponents(compact), [compact])
  return (
    <div className={className}>
      <ReactMarkdown components={components}>{content}</ReactMarkdown>
    </div>
  )
}

export function SourcesPanel({ sources }: { sources: string }) {
  return (
    <aside
      aria-label="Sources and limitations"
      className="mt-4 rounded-xl border border-hairline bg-surface p-4"
    >
      <div className="flex items-center gap-2">
        <Info className="h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-tertiary">
          Sources and limitations
        </p>
      </div>
      <MarkdownContent compact content={sources} className="mt-1.5" />
    </aside>
  )
}
