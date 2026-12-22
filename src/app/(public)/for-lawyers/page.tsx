import type { Metadata } from 'next'
import Link from 'next/link'
import {
  Briefcase,
  FolderLock,
  BrainCircuit,
  CalendarDays,
  MessagesSquare,
  FileSearch,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Clock,
  BarChart3,
} from 'lucide-react'
import { db } from '@/lib/db'
import { formatMoney } from '@/lib/api-client'
import { PublicPageHero } from '@/components/public/public-page-hero'
import { CtaBand } from '@/components/public/cta-band'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'For lawyers',
  description:
    'Kala Court as a practice operating system: consultations, matters, documents, billing and analytics, with bar-verified profiles clients can check.',
}

const FEATURES = [
  {
    icon: MessagesSquare,
    title: 'Consultations with context',
    text: 'Receive consultation requests with the matter already attached, review the documents first, and quote from the record instead of from memory.',
  },
  {
    icon: Briefcase,
    title: 'Matters that run themselves',
    text: 'Every matter carries reference numbers, stages, hearings, deadlines, tasks and a complete activity timeline, for court files and advisory work alike.',
  },
  {
    icon: FolderLock,
    title: 'Documents without the drawer',
    text: 'Drafts, filings and evidence in hashed matter storage with version history and exportable chain-of-custody reports when the record matters.',
  },
  {
    icon: Clock,
    title: 'Time and billing',
    text: 'Record billable and non-billable time against matters, issue invoices from the matter room and track what has been paid and what is outstanding.',
  },
  {
    icon: CalendarDays,
    title: 'A calendar that protects you',
    text: 'Hearing dates and limitation deadlines on one calendar across every matter, with reminders instead of reliance on memory or a diary page.',
  },
  {
    icon: BarChart3,
    title: 'Analytics on the practice',
    text: 'Matter load, consultation flow and billing position in one view, so capacity decisions are made on numbers rather than impressions.',
  },
]

const VERIFICATION_POINTS = [
  'A verification seal on your profile after bar credential review',
  'Published fees and specialisations so clients arrive informed',
  'Matter rooms that show clients progress, reducing status calls',
  'Professional reputation built on a record, not on word of mouth alone',
]

export default async function ForLawyersPage() {
  const plans = await db.subscriptionPlan.findMany({
    where: { audience: 'LAWYER', active: true },
    orderBy: { sortOrder: 'asc' },
  })

  return (
    <>
      <PublicPageHero
        eyebrow="For lawyers"
        title="A practice operating system, not another notebook."
        description="Advocates run demanding work on paper diaries, phone updates and scattered drafts. Kala Court gives the practice one system: consultations, matters, documents, time, billing and analytics, with a verified profile clients can trust."
      >
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href="/register?role=LAWYER"
            className="inline-flex h-11 items-center rounded-full bg-primary px-7 text-sm font-medium text-primary-foreground kc-transition hover:bg-gold-hover"
          >
            Join as a lawyer
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/find-a-lawyer"
            className="inline-flex h-11 items-center rounded-full border border-hairline-strong bg-elevated px-7 text-sm font-medium text-ink kc-transition hover:border-gold hover:text-gold"
          >
            See the network
          </Link>
        </div>
      </PublicPageHero>

      {/* Features */}
      <section className="border-y border-hairline bg-surface">
        <div className="kc-container py-16 md:py-24">
          <div className="max-w-2xl">
            <p className="eyebrow">The practice OS</p>
            <h2 className="kc-section-heading mt-3 text-ink">
              Everything a chamber runs on, in one place
            </h2>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="kc-card kc-lift p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-tint">
                  <feature.icon className="h-5 w-5 text-gold" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-[15px] font-semibold text-ink">{feature.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink-secondary">
                  {feature.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Verification benefits */}
      <section className="kc-container py-16 md:py-24">
        <div className="kc-dark-panel overflow-hidden">
          <div className="grid lg:grid-cols-[1.1fr_1fr]">
            <div className="p-8 md:p-12">
              <p className="eyebrow text-gold-bright">Verification</p>
              <h2 className="kc-section-heading mt-3 text-white">
                What the seal does for your practice
              </h2>
              <p className="mt-4 max-w-[56ch] text-[15px] leading-relaxed text-white/65">
                Clients on Kala Court arrive through profiles whose credentials
                have been reviewed. That review is the platform's work; the
                reputation it anchors is yours.
              </p>
              <ul className="mt-8 space-y-3.5">
                {VERIFICATION_POINTS.map((point) => (
                  <li key={point} className="flex items-start gap-3 text-[14px] text-white/75">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-bright" aria-hidden="true" />
                    {point}
                  </li>
                ))}
              </ul>
              <p className="mt-8 text-[13px] leading-relaxed text-white/40">
                Verification confirms that enrolment credentials were reviewed
                against the requirements of the relevant bar council. It is a
                trust signal for clients, not a promise about any case outcome.
              </p>
            </div>
            <div className="bg-dark-surface p-6 md:p-8 lg:border-l lg:border-white/10">
              <div className="rounded-2xl border border-white/10 bg-[#101216] p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gold-tint font-display text-lg text-gold-bright">
                    A
                  </div>
                  <div>
                    <p className="text-[15px] font-semibold text-white">Advocate profile</p>
                    <p className="text-xs text-white/50">Lahore, Punjab</p>
                  </div>
                </div>
                <div className="mt-5 space-y-0">
                  {[
                    { label: 'Verification', value: 'Bar credentials reviewed' },
                    { label: 'Specialisations', value: 'Civil, Property' },
                    { label: 'Consultation fee', value: 'Published up front' },
                    { label: 'Response', value: 'Requests in your inbox' },
                  ].map((row) => (
                    <div key={row.label} className="flex items-center justify-between border-b border-white/8 py-2.5 last:border-0">
                      <span className="text-[13px] text-white/50">{row.label}</span>
                      <span className="text-[13px] font-medium text-gold-bright">{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>
              <p className="mt-4 text-center text-[11px] text-white/35">
                Interface preview. Profiles are built from your registration and verification details.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Plans */}
      <section className="border-y border-hairline bg-surface">
        <div className="kc-container py-16 md:py-24">
          <div className="max-w-2xl">
            <p className="eyebrow">Plans</p>
            <h2 className="kc-section-heading mt-3 text-ink">
              Two plans for working advocates
            </h2>
            <p className="mt-4 max-w-[62ch] text-[15px] text-ink-secondary">
              Lawyer Professional covers a busy individual practice. Lawyer Elite
              adds capacity for chambers running several matters in parallel.
              Limits are stated per plan and enforced in the product.
            </p>
          </div>

          {plans.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-dashed border-hairline-strong bg-elevated px-8 py-12 text-center text-sm text-ink-secondary">
              Lawyer plans are being finalised and will appear on the pricing page shortly.
            </div>
          ) : (
            <div className="mt-10 grid gap-5 md:grid-cols-2 lg:max-w-3xl">
              {plans.map((plan, index) => {
                const features = JSON.parse(plan.features || '[]') as string[]
                const highlighted = index === 0
                return (
                  <div
                    key={plan.id}
                    className={`kc-card kc-lift flex flex-col p-6 ${
                      highlighted ? 'border-gold/50 ring-1 ring-gold/40' : ''
                    }`}
                  >
                    <h3 className="font-display text-2xl text-ink">{plan.name}</h3>
                    <p className="mt-1 text-xs text-ink-tertiary">{plan.tagline}</p>
                    <p className="mt-4 flex items-baseline gap-1.5">
                      <span className="font-display text-[34px] leading-none text-ink tnum">
                        {formatMoney(plan.priceMonthly, plan.currency)}
                      </span>
                      <span className="text-sm text-ink-secondary">/ month</span>
                    </p>
                    <ul className="mt-6 flex-1 space-y-2.5">
                      {features.map((feature) => (
                        <li key={feature} className="flex items-start gap-2.5 text-[13px] text-ink-secondary">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                    <Link
                      href="/register?role=LAWYER"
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
              })}
            </div>
          )}

          <p className="mt-8 max-w-[62ch] text-[13px] leading-relaxed text-ink-tertiary">
            Platform plans cover the software. Your professional fees for legal
            work are charged by you to your clients and are always separate from
            any Kala Court subscription.
          </p>
        </div>
      </section>

      {/* Intelligence + library strip */}
      <section className="kc-container py-16 md:py-24">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="kc-card p-8">
            <BrainCircuit className="h-6 w-6 text-gold" aria-hidden="true" />
            <h3 className="mt-4 font-display text-xl text-ink">Kala Intelligence for drafting</h3>
            <p className="mt-2 text-[14px] leading-relaxed text-ink-secondary">
              Summarise bulky records, detect missing clauses, compare two drafts
              line by line and prepare legal notices. Every output cites its
              sources and states its limits, so it is a first draft for you,
              never a replacement for your judgment.
            </p>
            <Link
              href="/intelligence"
              className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-gold hover:text-gold-hover kc-transition"
            >
              Explore Intelligence
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="kc-card p-8">
            <FileSearch className="h-6 w-6 text-gold" aria-hidden="true" />
            <h3 className="mt-4 font-display text-xl text-ink">Research without the detour</h3>
            <p className="mt-2 text-[14px] leading-relaxed text-ink-secondary">
              Statutes, procedural guides and definitions inside the same
              workspace as your matters, so research happens where the drafting
              happens instead of three tabs and a phone call away.
            </p>
            <Link
              href="/library"
              className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-gold hover:text-gold-hover kc-transition"
            >
              Browse the library
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Join the network"
        title="Register, submit your credentials, get verified."
        text="Registration starts the verification review. Your profile becomes visible in the network once your bar credentials check out."
        primary={{ href: '/register?role=LAWYER', label: 'Create a lawyer account' }}
        secondary={{ href: '/faq', label: 'Read the FAQ' }}
      />
    </>
  )
}
