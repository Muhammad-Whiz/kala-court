import {
  BrainCircuit,
  CalendarClock,
  Columns2,
  Gavel,
  ListChecks,
  MailWarning,
  ScrollText,
  type LucideIcon,
} from 'lucide-react'
import type { ModeKey } from './types'

export interface ModeConfig {
  key: ModeKey
  label: string
  hint: string
  icon: LucideIcon
  isChat: boolean
  inputLabel?: string
  inputPlaceholder?: string
  secondInputLabel?: string
  secondInputPlaceholder?: string
  submitLabel?: string
}

export const MODE_CONFIGS: ModeConfig[] = [
  {
    key: 'ASSISTANT',
    label: 'Ask Kala Intelligence',
    hint: 'Legal questions answered with sources, limits and no invented citations.',
    icon: BrainCircuit,
    isChat: true,
  },
  {
    key: 'SUMMARIZE',
    label: 'Summarize document',
    hint: 'A structured summary of a document you paste: key points, dates and risks.',
    icon: ScrollText,
    isChat: false,
    inputLabel: 'Document text',
    inputPlaceholder:
      'Paste or type the document you want summarized. At least 10 characters, up to 20000.',
    submitLabel: 'Summarize',
  },
  {
    key: 'CLAUSES',
    label: 'Detect clauses',
    hint: 'Scans a contract or agreement and reports detected, unusual and missing clauses.',
    icon: ListChecks,
    isChat: false,
    inputLabel: 'Contract or agreement text',
    inputPlaceholder:
      'Paste the contract text to scan for clauses. At least 10 characters, up to 20000.',
    submitLabel: 'Detect clauses',
  },
  {
    key: 'COMPARE',
    label: 'Compare documents',
    hint: 'Compares two documents term by term and flags differences and risks.',
    icon: Columns2,
    isChat: false,
    inputLabel: 'Document A',
    inputPlaceholder: 'Paste the first document. At least 10 characters, up to 20000.',
    secondInputLabel: 'Document B',
    secondInputPlaceholder: 'Paste the second document. At least 10 characters, up to 20000.',
    submitLabel: 'Compare documents',
  },
  {
    key: 'CHRONOLOGY',
    label: 'Build chronology',
    hint: 'Turns case notes and records into an ordered timeline. Dates are never invented.',
    icon: CalendarClock,
    isChat: false,
    inputLabel: 'Case notes and records',
    inputPlaceholder:
      'Paste the notes, letters or records that mention events and dates. At least 10 characters, up to 20000.',
    submitLabel: 'Build chronology',
  },
  {
    key: 'ARGUMENTS',
    label: 'Prepare arguments',
    hint: 'Frames issues, arguments for both sides and the evidence that would matter.',
    icon: Gavel,
    isChat: false,
    inputLabel: 'Matter description',
    inputPlaceholder:
      'Describe your matter, the dispute and your position. At least 10 characters, up to 20000.',
    submitLabel: 'Prepare arguments',
  },
  {
    key: 'NOTICE',
    label: 'Draft legal notice',
    hint: 'Builds a legal notice skeleton with placeholders for a lawyer to review.',
    icon: MailWarning,
    isChat: false,
    inputLabel: 'Facts for the notice',
    inputPlaceholder:
      'Describe the facts: parties, dates, events and the resolution you seek. At least 10 characters, up to 20000.',
    submitLabel: 'Draft notice',
  },
]

export function modeConfig(key: string): ModeConfig | undefined {
  return MODE_CONFIGS.find((mode) => mode.key === key)
}

export function modeLabel(key: string): string {
  return modeConfig(key)?.label ?? key
}

export function timeAgo(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000)
  if (seconds < 60) return 'Just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}
