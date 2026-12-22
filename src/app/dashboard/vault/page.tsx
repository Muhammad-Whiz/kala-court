import type { Metadata } from 'next'
import { AppShell } from '@/components/kala/app-shell'
import { requirePageUser } from '@/lib/auth'
import { EvidenceWorkspace } from '@/components/vault/evidence-workspace'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Evidence vault',
}

// Server shell: session check happens here, the workspace itself is a client
// island that talks to the vault API routes.
export default async function VaultPage() {
  const user = await requirePageUser()

  return (
    <AppShell>
      <EvidenceWorkspace userId={user.id} />
    </AppShell>
  )
}
