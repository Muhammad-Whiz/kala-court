import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, CheckCircle2, FolderLock, BrainCircuit } from 'lucide-react'
import { db } from '@/lib/db'
import { formatMoney } from '@/lib/api-client'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PublicPageHero } from '@/components/public/public-page-hero'
import { CtaBand } from '@/components/public/cta-band'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Pricing',
  description:
    'Kala Court plans for clients and lawyers: stated limits for matters, AI queries, storage and documents, with honest notes on payment status.',
}

interface PlanLimits {
  matters?: number
  aiQueriesPerMonth?: number
  storageMb?: number
  documents?: number
  collaborators?: number
}

function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  try {
    return JSON.parse(raw || '') as T
  } catch {
    return fallback
  }
}

function storageLabel(storageMb?: number): string {
  if (!storageMb) return 'Included'
  const gb = storageMb / 1024
  return gb >= 1 ? `${Math.round(gb)} GB` : `${storageMb} MB`
}

function LimitRow({ plan }: { plan: { limits: string } }) {
  const limits = parseJson<PlanLimits>(plan.limits, {})
  const rows: { label: string; value: string }[] = [
    { label: 'Matters', value: limits.matters ? String(limits.matters) : 'Included' },
    {
      label: 'AI queries / month',
      value: limits.aiQueriesPerMonth ? String(limits.aiQueriesPerMonth) : 'Included',
    },
    { label: 'Storage', value: storageLabel(limits.storageMb) },
    { label: 'Documents', value: limits.documents ? String(limits.documents) : 'Included' },
  ]
  return (
    <div className="mt-5 rounded-xl bg-surface border border-hairline px-4 py-2">
      {rows.map((row) => (
        <div
          key={row.label}
          className="flex items-center justify-between border-b border-hairline py-2 last:border-0"
        >
          <span className="text-[12.5px] text-ink-tertiary">{row.label}</span>
          <span className="text-[12.5px] font-semibold text-ink tnum">{row.value}</span>
        </div>
      ))}
    </div>
  )
}

function PlanCard({ plan, highlighted }: { plan: { key: string; name: string; tagline: string | null; priceMonthly: number; currency: string; features: string; limits: string }; highlighted: boolean }) {
  const features = parseJson<string[]>(plan.features, [])
  return (
    <div
      className={`kc-card kc-lift flex flex-col p-6 ${
        highlighted ? 'border-gold/50 ring-1 ring-gold/40' : ''
      }`}
    >
      {highlighted && (
        <span className="mb-3 self-start rounded-full bg-gold px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
          Most chosen
        </span>
      )}
      <h3 className="font-display text-2xl text-ink">{plan.name}</h3>
      <p className="mt-1 text-xs text-ink-tertiary">{plan.tagline}</p>
      <p className="mt-4 flex items-baseline gap-1.5">
        <span className="font-display text-[36px] leading-none text-ink tnum">
          {formatMoney(plan.priceMonthly, plan.currency)}
        </span>
        <span className="text-sm text-ink-secondary">/ month</span>
      </p>
      <LimitRow plan={plan} />
      <ul className="mt-6 flex-1 space-y-2.5">
        {features.map((feature) => (
          <li key={feature} className="flex items-start gap-2.5 text-[13px] text-ink-secondary">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
            {feature}
          </li>
        ))}
      </ul>
      <Link
        href={`/register?plan=${plan.key.toLowerCase()}`}
        className={`mt-6 inline-flex h-10 items-center justify-center rounded-full text-sm font-medium kc-transition ${
          highlighted
            ? 'bg-primary text-primary-foreground hover:bg-gold-hover'
            : 'border border-hairline-strong bg-elevated text-ink hover:border-gold hover:text-gold'
        }`}
      >
        Start with {plan.name}
      </Link>
    </div>
  )
}

export default async function PricingPage() {
  const plans = await db.subscriptionPlan.findMany({
    where: { active: true },
    orderBy: { sortOrder: 'asc' },
  })
  const clientPlans = plans.filter((plan) => plan.audience === 'CLIENT')
  const lawyerPlans = plans.filter((plan) => plan.audience === 'LAWYER')

  return (
    <>
      <PublicPageHero
        eyebrow="Plans"
        title="Clear plans, enforced limits, no surprises."
        description="Every plan states exactly what it includes: matters, AI queries, storage and documents. Lawyer fees are always separate from platform subscriptions."
      />

      {/* Plans */}
      <section className="kc-container pb-16 md:pb-24">
        <Tabs defaultValue="client" className="w-full">
          <TabsList className="mx-auto flex w-full max-w-md rounded-full border border-hairline bg-elevated p-1">
            <TabsTrigger
              value="client"
              className="flex-1 rounded-full text-sm data-[state=active]:bg-dark-canvas data-[state=active]:text-white"
            >
              Client plans
            </TabsTrigger>
            <TabsTrigger
              value="lawyer"
              className="flex-1 rounded-full text-sm data-[state=active]:bg-dark-canvas data-[state=active]:text-white"
            >
              Lawyer plans
            </TabsTrigger>
          </TabsList>

          <TabsContent value="client" className="mt-10">
            {clientPlans.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-hairline-strong bg-elevated px-8 py-12 text-center text-sm text-ink-secondary">
                Client plans are being finalised and will appear here shortly.
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-3">
                {clientPlans.map((plan, index) => (
                  <PlanCard key={plan.id} plan={plan} highlighted={index === 1} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="lawyer" className="mt-10">
            {lawyerPlans.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-hairline-strong bg-elevated px-8 py-12 text-center text-sm text-ink-secondary">
                Lawyer plans are being finalised and will appear here shortly.
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2 lg:max-w-3xl lg:mx-auto">
                {lawyerPlans.map((plan, index) => (
                  <PlanCard key={plan.id} plan={plan} highlighted={index === 0} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        <div className="mx-auto mt-10 max-w-3xl rounded-2xl bg-surface border border-hairline p-6 md:p-8">
          <p className="text-[14px] leading-relaxed text-ink-secondary">
            Online payment is being connected. Subscriptions are recorded as
            awaiting payment until then. Lawyer professional fees are always
            separate from platform plans.
          </p>
          <p className="mt-3 text-[13px] leading-relaxed text-ink-tertiary">
            Firm plans are in preparation and are not listed yet. Every limit on
            this page is enforced in the product, not just printed here.
          </p>
        </div>
      </section>

      {/* What plans include */}
      <section className="border-y border-hairline bg-surface">
        <div className="kc-container py-16 md:py-24">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="kc-card p-8">
              <BrainCircuit className="h-6 w-6 text-gold" aria-hidden="true" />
              <h2 className="mt-4 font-display text-xl text-ink">AI queries, metered honestly</h2>
              <p className="mt-2.5 text-[14px] leading-relaxed text-ink-secondary">
                Each plan includes a monthly quota of Kala Intelligence queries.
                Usage is metered per user and enforced against the quota, and
                the count is visible in your workspace. Queries do not roll
                over between months; the plan page never promises unlimited
                anything.
              </p>
            </div>
            <div className="kc-card p-8">
              <FolderLock className="h-6 w-6 text-gold" aria-hidden="true" />
              <h2 className="mt-4 font-display text-xl text-ink">Storage and documents</h2>
              <p className="mt-2.5 text-[14px] leading-relaxed text-ink-secondary">
                Storage covers documents and evidence in Kala Vault under a
                per-file cap of 10 MB, with quotas enforced per plan. When a
                limit is reached, the platform says so plainly instead of
                silently failing an upload.
              </p>
            </div>
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Get started"
        title="Start on a plan, change when the workload changes."
        text="Pick a plan during registration, or begin on the free tier and upgrade when your matters demand more room."
        primary={{ href: '/register', label: 'Create your workspace' }}
        secondary={{ href: '/faq', label: 'Read the FAQ' }}
      />
    </>
  )
}
