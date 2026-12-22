import { AppShell } from '@/components/kala/app-shell'
import { PageHeader } from '@/components/kala/page-header'
import { StatCard } from '@/components/kala/stat-card'
import { StatusBadge } from '@/components/kala/status-badge'
import { EmptyState } from '@/components/kala/empty-state'
import { db } from '@/lib/db'
import { getEntitlements } from '@/lib/entitlements'
import { requirePageUser } from '@/lib/auth'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import {
  Briefcase,
  CalendarDays,
  FolderLock,
  BrainCircuit,
  ArrowRight,
  AlertTriangle,
  FileText,
} from 'lucide-react'
import { formatDate } from '@/lib/api-client'

export const dynamic = 'force-dynamic'

function daysUntil(date: Date): number {
  return Math.ceil((date.getTime() - Date.now()) / 86400000)
}

export default async function DashboardOverviewPage() {
  const user = await requirePageUser()
  const entitlements = await getEntitlements(user.id)

  const isLawyer = user.role === 'LAWYER' || user.role === 'FIRM_ADMIN'

  const [matters, upcomingHearings, openDeadlines, recentDocs] = await Promise.all([
    db.matter.findMany({
      where: isLawyer ? { lawyerId: user.id, status: { notIn: ['ARCHIVED'] } } : { clientId: user.id, status: { notIn: ['ARCHIVED'] } },
      orderBy: { updatedAt: 'desc' },
      take: 6,
    }),
    db.hearing.findMany({
      where: {
        status: 'SCHEDULED',
        hearingDate: { gte: new Date() },
        matter: isLawyer ? { lawyerId: user.id } : { clientId: user.id },
      },
      orderBy: { hearingDate: 'asc' },
      take: 4,
      include: { matter: { select: { title: true, reference: true } } },
    }),
    db.deadline.findMany({
      where: {
        status: 'OPEN',
        dueDate: { gte: new Date(Date.now() - 86400000) },
        matter: isLawyer ? { lawyerId: user.id } : { clientId: user.id },
      },
      orderBy: { dueDate: 'asc' },
      take: 4,
      include: { matter: { select: { title: true, reference: true } } },
    }),
    db.document.findMany({
      where: { ownerId: user.id, status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
      take: 4,
      select: { id: true, name: true, createdAt: true, sizeBytes: true },
    }),
  ])

  const activeCount = matters.filter((m) => m.status === 'ACTIVE' || m.status === 'HEARING_SCHEDULED').length
  const storagePercent = Math.min(
    100,
    Math.round((entitlements.usage.storageMb / entitlements.limits.storageMb) * 100)
  )

  return (
    <AppShell>
      <PageHeader
        eyebrow={`Assalam o Alaikum, ${user.name.split(' ')[0]}`}
        title={isLawyer ? 'Your practice at a glance' : 'Your legal workspace at a glance'}
        description={
          isLawyer
            ? 'Matters, consultations and deadlines across your practice, kept current in one place.'
            : 'Your matters, documents and deadlines, kept current in one place.'
        }
        actions={
          <Button asChild className="rounded-full">
            <Link href="/dashboard/matters">
              {isLawyer ? 'Open matters' : 'My matters'}
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Link>
          </Button>
        }
      />

      {!user.emailVerified && (
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-pending/30 bg-pending-tint p-4">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-pending" />
          <div className="text-sm text-ink-secondary">
            <span className="font-medium text-ink">Verify your email address.</span> Account
            recovery and notices depend on it. Email delivery is not connected on this
            deployment yet, so contact the platform team to complete verification, or
            resend from{' '}
            <Link href="/dashboard/settings" className="font-medium text-gold hover:text-gold-hover">
              settings
            </Link>
            .
          </div>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={isLawyer ? 'Active matters' : 'My active matters'} value={activeCount} hint={`${matters.length} total in list`} />
        <StatCard label="Upcoming hearings" value={upcomingHearings.length} hint="Next 4 scheduled" />
        <StatCard label="Open deadlines" value={openDeadlines.length} hint="Tracked with reminders" />
        <StatCard
          label="Vault storage"
          value={`${entitlements.usage.storageMb} MB`}
          hint={`${storagePercent}% of ${entitlements.limits.storageMb} MB on ${entitlements.planName}`}
          accent={storagePercent > 85}
        />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="kc-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg text-ink">Recent matters</h2>
            <Link href="/dashboard/matters" className="text-xs font-medium text-gold hover:text-gold-hover">
              View all
            </Link>
          </div>
          {matters.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              className="mt-4 border-0 bg-canvas py-10"
              title="No matters yet"
              description={
                isLawyer
                  ? 'Matters appear here once clients engage you or you create one from an accepted consultation.'
                  : 'Create your first matter to organise documents, deadlines and communication.'
              }
              action={
                <Button asChild variant="outline" className="rounded-full">
                  <Link href="/dashboard/matters">Create a matter</Link>
                </Button>
              }
            />
          ) : (
            <ul className="mt-3 divide-y divide-hairline">
              {matters.map((matter) => (
                <li key={matter.id}>
                  <Link
                    href={`/dashboard/matters/${matter.id}`}
                    className="flex items-center justify-between gap-3 rounded-lg px-2 py-3 kc-transition hover:bg-canvas/60"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{matter.title}</p>
                      <p className="tnum text-xs text-ink-tertiary">
                        {matter.reference} · opened {formatDate(matter.openedAt)}
                      </p>
                    </div>
                    <StatusBadge status={matter.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="kc-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg text-ink">Schedule ahead</h2>
            <Link href="/dashboard/calendar" className="text-xs font-medium text-gold hover:text-gold-hover">
              Calendar
            </Link>
          </div>
          {upcomingHearings.length === 0 && openDeadlines.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              className="mt-4 border-0 bg-canvas py-10"
              title="Nothing scheduled"
              description="Hearings and deadlines land here as soon as they are added to a matter."
            />
          ) : (
            <ul className="mt-3 space-y-3">
              {upcomingHearings.map((hearing) => (
                <li key={hearing.id} className="flex items-center gap-3 rounded-lg bg-canvas p-3">
                  <CalendarDays className="h-4 w-4 shrink-0 text-gold" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{hearing.title}</p>
                    <p className="tnum text-xs text-ink-tertiary">
                      Hearing · {formatDate(hearing.hearingDate)} · {hearing.matter.reference}
                    </p>
                  </div>
                </li>
              ))}
              {openDeadlines.map((deadline) => {
                const days = daysUntil(deadline.dueDate)
                return (
                  <li key={deadline.id} className="flex items-center gap-3 rounded-lg bg-canvas p-3">
                    <AlertTriangle className={`h-4 w-4 shrink-0 ${days <= 3 ? 'text-crimson' : 'text-pending'}`} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{deadline.title}</p>
                      <p className="tnum text-xs text-ink-tertiary">
                        Deadline · {formatDate(deadline.dueDate)} · {deadline.matter.reference}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Link href="/dashboard/vault" className="kc-card kc-lift flex items-center gap-4 p-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-tint">
            <FolderLock className="h-5 w-5 text-gold" />
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">Kala Vault</p>
            <p className="text-xs text-ink-secondary">{entitlements.usage.documents} files secured</p>
          </div>
        </Link>
        <Link href="/dashboard/intelligence" className="kc-card kc-lift flex items-center gap-4 p-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-tint">
            <BrainCircuit className="h-5 w-5 text-gold" />
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">Kala Intelligence</p>
            <p className="tnum text-xs text-ink-secondary">
              {entitlements.usage.aiQueriesThisMonth}/{entitlements.limits.aiQueriesPerMonth} queries this month
            </p>
          </div>
        </Link>
        <Link href="/dashboard/documents" className="kc-card kc-lift flex items-center gap-4 p-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-tint">
            <FileText className="h-5 w-5 text-gold" />
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">Recent documents</p>
            <p className="text-xs text-ink-secondary">
              {recentDocs.length > 0 ? `Latest: ${recentDocs[0].name.slice(0, 28)}` : 'No uploads yet'}
            </p>
          </div>
        </Link>
      </div>
    </AppShell>
  )
}
