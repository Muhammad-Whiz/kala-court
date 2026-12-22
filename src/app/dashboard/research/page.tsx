import type { Metadata } from 'next'
import { AppShell } from '@/components/kala/app-shell'
import { ResearchLibrary } from '@/components/research/research-library'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Research library | Kala Court',
  description:
    'Browse published statutes, procedures, guides and reference notes, then save sources into your own research collections.',
}

export default function ResearchPage() {
  return (
    <AppShell>
      <ResearchLibrary />
    </AppShell>
  )
}
