'use client'

import * as React from 'react'
import { apiGet, apiPatch, formatDate } from '@/lib/api-client'
import { useToast } from '@/hooks/use-toast'
import { StatusBadge } from '@/components/kala/status-badge'
import { EmptyState } from '@/components/kala/empty-state'
import { CardsSkeleton, Paginated, PaginationBar, ConfirmDialog } from './kit'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { BadgeCheck, ScrollText } from 'lucide-react'

interface CredentialRow {
  id: string
  type: string
  authority: string
  number: string | null
  issuedDate: string | null
  expiresAt: string | null
  verificationStatus: string
  notes: string | null
}

interface VerificationRow {
  id: string
  targetRole: string
  status: string
  submittedAt: string
  reviewedAt: string | null
  notes: string | null
  requestor: {
    id: string
    name: string
    email: string
    role: string
    status: string
    city: string | null
    createdAt: string
    lawyerProfile: {
      id: string
      verificationStatus: string
      barCouncil: string | null
      barNumber: string | null
      licenseCountry: string
      licenseJurisdiction: string | null
      city: string | null
      yearsExperience: number
      firmName: string | null
      specializations: string
      credentials: CredentialRow[]
    } | null
  }
  reviewedBy: { name: string; email: string } | null
}

const TAB_STATUSES = ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED'] as const
const PAGE_SIZE = 10

const CREDENTIAL_TYPE_LABELS: Record<string, string> = {
  BAR_LICENSE: 'Bar licence',
  LAW_DEGREE: 'Law degree',
  MEMBERSHIP: 'Membership',
  IDENTITY: 'Identity document',
}

export function VerificationManager() {
  const { toast } = useToast()
  const [tab, setTab] = React.useState<string>('SUBMITTED')
  const [page, setPage] = React.useState(1)

  const [data, setData] = React.useState<Paginated<VerificationRow> | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  const [notesById, setNotesById] = React.useState<Record<string, string>>({})
  const [decision, setDecision] = React.useState<{ row: VerificationRow; kind: 'APPROVED' | 'REJECTED' | 'UNDER_REVIEW' } | null>(null)
  const [busy, setBusy] = React.useState(false)

  React.useEffect(() => {
    setPage(1)
  }, [tab])

  const load = React.useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) })
      if (tab !== 'ALL') params.set('status', tab)
      const result = await apiGet<Paginated<VerificationRow>>(`/api/admin/verification?${params.toString()}`)
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load verification queue')
    } finally {
      setLoading(false)
    }
  }, [tab, page])

  React.useEffect(() => {
    void load()
  }, [load])

  async function decide() {
    if (!decision) return
    setBusy(true)
    try {
      const notes = notesById[decision.row.id]?.trim()
      await apiPatch(`/api/admin/verification/${decision.row.id}`, {
        status: decision.kind,
        ...(notes ? { notes } : {}),
      })
      toast({
        title:
          decision.kind === 'APPROVED'
            ? 'Verification approved'
            : decision.kind === 'REJECTED'
              ? 'Verification rejected'
              : 'Moved to review',
        description:
          decision.kind === 'APPROVED'
            ? 'The lawyer profile is now VERIFIED and all submitted credentials were marked verified.'
            : decision.kind === 'REJECTED'
              ? 'The lawyer profile was marked REJECTED.'
              : 'The request is now marked UNDER_REVIEW.',
      })
      setDecision(null)
      await load()
    } catch (err) {
      toast({
        title: 'Action failed',
        description: err instanceof Error ? err.message : 'Could not update the verification request.',
        variant: 'destructive',
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Tabs value={tab} onValueChange={(next) => setTab(next)}>
        <TabsList className="flex-wrap justify-start">
          {(['SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED'] as const).map((value) => (
            <TabsTrigger key={value} value={value}>
              {value === 'SUBMITTED'
                ? 'Submitted'
                : value === 'UNDER_REVIEW'
                  ? 'Under review'
                  : value === 'APPROVED'
                    ? 'Approved'
                    : 'Rejected'}
            </TabsTrigger>
          ))}
          <TabsTrigger value="ALL">All</TabsTrigger>
        </TabsList>
      </Tabs>

      {loading ? (
        <CardsSkeleton count={3} />
      ) : error ? (
        <EmptyState icon={ScrollText} title="Queue unavailable" description={error} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={BadgeCheck}
          title="No verification requests"
          description={
            tab === 'ALL'
              ? 'Lawyer and firm verification requests appear here as they are submitted.'
              : `No ${tab.replaceAll('_', ' ').toLowerCase()} requests right now.`
          }
        />
      ) : (
        <>
          <div className="scroll-slim max-h-[70vh] space-y-4 overflow-y-auto pr-1">
            {data.items.map((row) => {
              const profile = row.requestor.lawyerProfile
              const openDecisions = row.status === 'SUBMITTED' || row.status === 'UNDER_REVIEW'
              return (
                <article key={row.id} className="kc-card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-lg text-ink">{row.requestor.name}</h3>
                      <p className="text-sm text-ink-secondary">{row.requestor.email}</p>
                      <p className="mt-1 text-xs text-ink-tertiary">
                        Target role: {row.targetRole.replaceAll('_', ' ').toLowerCase()}, submitted {formatDate(row.submittedAt)}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <StatusBadge status={row.status} />
                      {profile ? (
                        <StatusBadge status={profile.verificationStatus} className="text-[10px]" />
                      ) : (
                        <span className="text-[11px] text-ink-tertiary">No lawyer profile</span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <section className="kc-panel p-4" aria-label="Bar details">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-tertiary">Bar details</p>
                      <dl className="mt-3 space-y-2 text-sm">
                        <div className="flex justify-between gap-4">
                          <dt className="text-ink-secondary">Bar council</dt>
                          <dd className="text-right text-ink">{profile?.barCouncil ?? 'Not set'}</dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-ink-secondary">Bar number</dt>
                          <dd className="tnum text-right text-ink">{profile?.barNumber ?? 'Not set'}</dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-ink-secondary">Licence</dt>
                          <dd className="text-right text-ink">
                            {profile?.licenseCountry ?? 'Pakistan'}
                            {profile?.licenseJurisdiction ? `, ${profile.licenseJurisdiction}` : ''}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-ink-secondary">City</dt>
                          <dd className="text-right text-ink">{profile?.city ?? row.requestor.city ?? 'Not set'}</dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-ink-secondary">Experience</dt>
                          <dd className="tnum text-right text-ink">{profile?.yearsExperience ?? 0} years</dd>
                        </div>
                        {profile?.firmName ? (
                          <div className="flex justify-between gap-4">
                            <dt className="text-ink-secondary">Firm</dt>
                            <dd className="text-right text-ink">{profile.firmName}</dd>
                          </div>
                        ) : null}
                      </dl>
                    </section>

                    <section className="kc-panel p-4" aria-label="Submitted credentials">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-tertiary">
                        Submitted credentials ({profile?.credentials.length ?? 0})
                      </p>
                      {(profile?.credentials.length ?? 0) === 0 ? (
                        <p className="mt-3 text-sm text-ink-secondary">No credentials were submitted with this request.</p>
                      ) : (
                        <ul className="mt-3 space-y-3">
                          {profile?.credentials.map((credential) => (
                            <li key={credential.id} className="rounded-xl bg-elevated p-3">
                              <div className="flex items-center justify-between gap-3">
                                <span className="text-sm font-medium text-ink">
                                  {CREDENTIAL_TYPE_LABELS[credential.type] ?? credential.type.replaceAll('_', ' ')}
                                </span>
                                <StatusBadge status={credential.verificationStatus} className="text-[10px]" />
                              </div>
                              <p className="mt-1 text-xs text-ink-secondary">
                                {credential.authority}
                                {credential.number ? `, no. ${credential.number}` : ''}
                              </p>
                              <p className="tnum mt-0.5 text-xs text-ink-tertiary">
                                Issued {formatDate(credential.issuedDate)}
                                {credential.expiresAt ? `, expires ${formatDate(credential.expiresAt)}` : ''}
                              </p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  </div>

                  {openDecisions ? (
                    <div className="mt-4 space-y-1.5">
                      <Label htmlFor={`notes-${row.id}`} className="text-sm text-ink">
                        Review notes, stored with the request and audit log
                      </Label>
                      <Textarea
                        id={`notes-${row.id}`}
                        value={notesById[row.id] ?? row.notes ?? ''}
                        onChange={(event) =>
                          setNotesById((current) => ({ ...current, [row.id]: event.target.value }))
                        }
                        placeholder="Anything the platform team should know about this decision"
                        rows={2}
                        maxLength={2000}
                      />
                      <div className="flex flex-wrap gap-2 pt-1">
                        {row.status === 'SUBMITTED' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setDecision({ row, kind: 'UNDER_REVIEW' })}
                          >
                            Move to review
                          </Button>
                        )}
                        <Button
                          size="sm"
                          className="bg-verified text-white hover:bg-verified/90"
                          onClick={() => setDecision({ row, kind: 'APPROVED' })}
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => setDecision({ row, kind: 'REJECTED' })}
                        >
                          Reject
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 rounded-xl bg-surface p-3 text-xs text-ink-secondary">
                      {row.reviewedAt ? (
                        <>
                          Reviewed {formatDate(row.reviewedAt)}
                          {row.reviewedBy ? ` by ${row.reviewedBy.name}` : ''}.
                          {row.notes ? ` Notes: ${row.notes}` : ''}
                        </>
                      ) : (
                        'Not reviewed yet.'
                      )}
                    </div>
                  )}
                </article>
              )
            })}
          </div>

          <PaginationBar page={data.page} pages={data.pages} total={data.total} onPage={setPage} label="requests" />
        </>
      )}

      {decision && (
        <ConfirmDialog
          open
          onOpenChange={(next) => {
            if (!next) setDecision(null)
          }}
          title={
            decision.kind === 'APPROVED'
              ? 'Approve this verification?'
              : decision.kind === 'REJECTED'
                ? 'Reject this verification?'
                : 'Move this request to review?'
          }
          description={
            decision.kind === 'APPROVED'
              ? 'The lawyer profile becomes VERIFIED and every submitted credential is marked verified with your name recorded. This action is written to the audit log.'
              : decision.kind === 'REJECTED'
                ? 'The lawyer profile is marked REJECTED. This action is written to the audit log.'
                : 'The request status becomes UNDER_REVIEW. No profile changes are made yet.'
          }
          confirmLabel={decision.kind === 'APPROVED' ? 'Approve' : decision.kind === 'REJECTED' ? 'Reject' : 'Move to review'}
          destructive={decision.kind === 'REJECTED'}
          busy={busy}
          onConfirm={() => void decide()}
        />
      )}
    </div>
  )
}
