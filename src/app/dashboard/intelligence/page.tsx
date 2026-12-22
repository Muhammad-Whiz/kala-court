import type { Metadata } from 'next'
import { AppShell } from '@/components/kala/app-shell'
import { IntelligenceWorkspace } from '@/components/intelligence/intelligence-workspace'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Kala Intelligence | Kala Court',
  description:
    'Legal AI workspace: ask legal questions, summarize documents, detect clauses, compare documents, build chronologies, prepare arguments and draft notices.',
}

export default function IntelligencePage() {
  return (
    <AppShell>
      <IntelligenceWorkspace />
    </AppShell>
  )
}
