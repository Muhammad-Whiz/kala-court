'use client'

import * as React from 'react'
import Link from 'next/link'
import { Loader2, Users, MessageSquare, RefreshCw, Phone, Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { StatusBadge } from '@/components/kala/status-badge'
import { EmptyState } from '@/components/kala/empty-state'
import { useToast } from '@/hooks/use-toast'
import { apiGet, formatDate, formatDateTime, formatMoney, ApiError } from '@/lib/api-client'

export interface ClientRow {
  id: string
  name: string
  maskedEmail: string
  city: string | null
  country: string
  matterCount: number
  activeMatterCount: number
  consultationCount: number
  lastConsultationDate: string | null
  lastActivityAt: string | null
  engagementStatus: string
}

interface ClientDetail {
  client: {
    id: string
    name: string
    maskedEmail: string
    city: string | null
    country: string
    nationality: string | null
    kycStatus: string
  }
  matters: {
    id: string
    reference: string
    title: string
    status: string
    priority: string
    openedAt: string
    updatedAt: string
  }[]
  consultations: {
    id: string
    topic: string
    preferredDate: string
    mode: string
    status: string
    fee: number
    currency: string
    createdAt: string
  }[]
}

// Lawyer CRM: responsive clients table with a detail dialog fed by
// /api/clients/[id]. Emails are masked server side, never sent in full.
export function ClientsView() {
  const { toast } = useToast()
  const [items, setItems] = React.useState<ClientRow[]>([])
  const [loading, setLoading] = React.useState(true)
  const [refreshing, setRefreshing] = React.useState(false)
  const [detail, setDetail] = React.useState<ClientDetail | null>(null)
  const [detailLoading, setDetailLoading] = React.useState(false)

  const load = React.useCallback(
    async (showRefreshing = false) => {
      if (showRefreshing) setRefreshing(true)
      try {
        const data = await apiGet<{ items: ClientRow[] }>('/api/clients')
        setItems(data.items)
      } catch (err) {
        toast({
          title: 'Could not load clients',
          description: err instanceof ApiError ? err.message : 'Please try again.',
          variant: 'destructive',
        })
      } finally {
        setLoading(false)
        if (showRefreshing) setRefreshing(false)
      }
    },
    [toast]
  )

  React.useEffect(() => {
    load()
  }, [load])

  async function openDetail(id: string) {
    setDetailLoading(true)
    setDetail(null)
    try {
      const data = await apiGet<ClientDetail>(`/api/clients/${id}`)
      setDetail(data)
    } catch (err) {
      toast({
        title: 'Could not load client details',
        description: err instanceof ApiError ? err.message : 'Please try again.',
        variant: 'destructive',
      })
    } finally {
      setDetailLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm text-ink-tertiary">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        Loading your clients
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title="No clients yet"
        description="Clients appear here once you share a consultation, engagement or matter with them. Accept a consultation request or get hired through an engagement to start building your book."
      />
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-ink-secondary">
          <span className="tnum font-semibold text-ink">{items.length}</span>{' '}
          {items.length === 1 ? 'client' : 'clients'} across your consultations, engagements and
          matters.
        </p>
        <Button
          variant="outline"
          size="sm"
          className="rounded-full"
          onClick={() => load(true)}
          disabled={refreshing}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
          Refresh
        </Button>
      </div>

      {/* Desktop table */}
      <div className="kc-card hidden overflow-hidden md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-hairline bg-surface text-[11px] uppercase tracking-wide text-ink-tertiary">
              <th className="px-4 py-3 font-semibold">Client</th>
              <th className="px-4 py-3 font-semibold">City</th>
              <th className="px-4 py-3 font-semibold">Matters</th>
              <th className="px-4 py-3 font-semibold">Last consultation</th>
              <th className="px-4 py-3 font-semibold">Engagement</th>
              <th className="px-4 py-3 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((row) => (
              <tr key={row.id} className="border-b border-hairline last:border-0 hover:bg-surface/60">
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => openDetail(row.id)}
                    className="text-left font-medium text-ink kc-transition hover:text-gold"
                  >
                    {row.name}
                    <span className="block text-xs font-normal text-ink-tertiary">{row.maskedEmail}</span>
                  </button>
                </td>
                <td className="px-4 py-3 text-ink-secondary">{row.city ?? 'Not set'}</td>
                <td className="px-4 py-3 tnum text-ink-secondary">
                  {row.activeMatterCount} active / {row.matterCount} total
                </td>
                <td className="px-4 py-3 tnum text-ink-secondary">
                  {row.lastConsultationDate ? formatDate(row.lastConsultationDate) : 'None yet'}
                </td>
                <td className="px-4 py-3">
                  {row.engagementStatus === 'NONE' ? (
                    <span className="text-xs text-ink-tertiary">No engagement</span>
                  ) : (
                    <StatusBadge status={row.engagementStatus} />
                  )}
                </td>
                <td className="px-4 py-3">
                  <Button asChild variant="outline" size="sm" className="rounded-full">
                    <Link href="/dashboard/messages">
                      <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                      Message
                    </Link>
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <ul className="flex flex-col gap-3 md:hidden">
        {items.map((row) => (
          <li key={row.id} className="kc-card p-4">
            <div className="flex items-start justify-between gap-3">
              <button
                type="button"
                onClick={() => openDetail(row.id)}
                className="min-w-0 text-left"
              >
                <span className="block truncate font-medium text-ink">{row.name}</span>
                <span className="block truncate text-xs text-ink-tertiary">{row.maskedEmail}</span>
                <span className="mt-1 block text-xs text-ink-tertiary">
                  {row.city ?? 'City not set'}
                </span>
              </button>
              {row.engagementStatus === 'NONE' ? (
                <span className="text-[11px] text-ink-tertiary">No engagement</span>
              ) : (
                <StatusBadge status={row.engagementStatus} />
              )}
            </div>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-hairline pt-3 text-xs text-ink-tertiary">
              <span className="tnum">
                {row.activeMatterCount} active / {row.matterCount} matters
              </span>
              <span className="tnum">
                Last consultation:{' '}
                {row.lastConsultationDate ? formatDate(row.lastConsultationDate) : 'none'}
              </span>
            </div>
            <div className="mt-3">
              <Button asChild variant="outline" size="sm" className="rounded-full">
                <Link href="/dashboard/messages">
                  <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  Message
                </Link>
              </Button>
            </div>
          </li>
        ))}
      </ul>

      <Dialog
        open={detail !== null || detailLoading}
        onOpenChange={(open) => {
          if (!open) {
            setDetail(null)
            setDetailLoading(false)
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          {detailLoading || !detail ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-ink-tertiary">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Loading client details
            </div>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-xl text-ink">{detail.client.name}</DialogTitle>
                <DialogDescription>
                  Shared history between you and this client. Contact details stay masked here; use
                  Messages for conversations.
                </DialogDescription>
              </DialogHeader>

              <div className="kc-panel flex flex-wrap gap-x-6 gap-y-2 px-4 py-3 text-xs text-ink-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  {detail.client.maskedEmail}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  {detail.client.city ?? 'City not set'}, {detail.client.country}
                </span>
                <span>KYC: {detail.client.kycStatus.toLowerCase().replaceAll('_', ' ')}</span>
              </div>

              <section aria-label="Shared matters" className="flex flex-col gap-2">
                <h3 className="eyebrow">Shared matters</h3>
                {detail.matters.length === 0 ? (
                  <p className="text-sm text-ink-tertiary">No matters yet.</p>
                ) : (
                  <ul className="scroll-slim flex max-h-56 flex-col gap-2 overflow-y-auto pr-1">
                    {detail.matters.map((matter) => (
                      <li key={matter.id} className="kc-card flex items-center justify-between gap-3 px-3.5 py-2.5">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-ink">{matter.title}</p>
                          <p className="tnum text-xs text-ink-tertiary">
                            {matter.reference} · updated {formatDate(matter.updatedAt)}
                          </p>
                        </div>
                        <StatusBadge status={matter.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section aria-label="Consultation history" className="flex flex-col gap-2">
                <h3 className="eyebrow">Consultation history</h3>
                {detail.consultations.length === 0 ? (
                  <p className="text-sm text-ink-tertiary">No consultations yet.</p>
                ) : (
                  <ul className="scroll-slim flex max-h-56 flex-col gap-2 overflow-y-auto pr-1">
                    {detail.consultations.map((consultation) => (
                      <li key={consultation.id} className="kc-card px-3.5 py-2.5">
                        <div className="flex items-center justify-between gap-3">
                          <p className="truncate text-sm font-medium text-ink">{consultation.topic}</p>
                          <StatusBadge status={consultation.status} />
                        </div>
                        <p className="tnum mt-1 text-xs text-ink-tertiary">
                          {formatDateTime(consultation.preferredDate)} ·{' '}
                          {consultation.fee > 0
                            ? formatMoney(consultation.fee, consultation.currency)
                            : 'Free'}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
