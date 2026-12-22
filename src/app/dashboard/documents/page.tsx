import type { Metadata } from 'next'
import { AppShell } from '@/components/kala/app-shell'
import { requirePageUser } from '@/lib/auth'
import { DocumentsWorkspace } from '@/components/vault/documents-workspace'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Documents',
}

// Server shell: session check happens here, the workspace itself is a client
// island that talks to the vault API routes.
export default async function DocumentsPage() {
  const user = await requirePageUser()

  return (
    <AppShell>
      <DocumentsWorkspace userId={user.id} />
    </AppShell>
  )
}
