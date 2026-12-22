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
} from 'lucide-react'
import { db } from '@/lib/db'
import { formatMoney } from '@/lib/api-client'
import { PublicPageHero } from '@/components/public/public-page-hero'
import { CtaBand } from '@/components/public/cta-band'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'For individuals',
  description:
    'Kala Court for individuals and businesses: organise personal legal matters, keep evidence safe, understand procedure and engage verified lawyers.',
}

const FEATURES = [
  {
    icon: Briefcase,
    title: 'Every matter in one room',
    text: 'A reference number, a stage, hearings, deadlines and a full activity timeline for each case, property dispute or family matter you are dealing with.',
  },
  {
    icon: FolderLock,
    title: 'A vault that protects evidence',
    text: 'Photographs, videos, audio and documents hashed on upload, with version history and expiring share links instead of chat forwarding.',
  },
  {
    icon: BrainCircuit,
    title: 'Plain-language legal information',
    text: 'Ask Kala Intelligence what a notice means or what a procedure requires. Answers name their jurisdiction and say when a lawyer is needed.',
  },
  {
    icon: CalendarDays,
    title: 'Deadlines that surface early',
    text: 'Limitation dates, filing windows and hearing dates on one calendar, visible to everyone on the matter instead of buried in a chat.',
  },
  {
    icon: MessagesSquare,
    title: 'Updates without chasing',
    text: 'Your lawyer posts hearing outcomes, documents and next steps in the matter room. You stop calling for status and start reading the record.',
  },
  {
    icon: FileSearch,
    title: 'A library you can actually use',
    text: 'Statutes, procedural guides and legal definitions written for the Pakistani context, searchable in the same workspace as your documents.',
  },
]

export default async function ForIndividualsPage() {
  const plans = await db.subscriptionPlan.findMany({
    where: { audience: 'CLIENT', active: true },
    orderBy: { sortOrder: 'asc' },
  })

  return (
    <>
      <PublicPageHero
        eyebrow="For individuals"
        title="Your legal life, organised at last."
        description="A property dispute, a family matter, a recovery claim, a business contract: each one produces paper, deadlines and questions. Kala Court gives all of it one structured home and, when you need it, a verified lawyer."
      >
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href="/register"
            className="inline-flex h-11 items-center rounded-full bg-primary px-7 text-sm font-medium text-primary-foreground kc-transition hover:bg-gold-hover"
          >
            Create your workspace
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/how-it-works"
            className="inline-flex h-11 items-center rounded-full border border-hairline-strong bg-elevated px-7 text-sm font-medium text-ink kc-transition hover:border-gold hover:text-gold"
          >
            See how it works
          </Link>
        </div>
      </PublicPageHero>

      {/* Features */}
      <section className="border-y border-hairline bg-surface">
        <div className="kc-container py-16 md:py-24">
          <div className="max-w-2xl">
            <p className="eyebrow">What you get</p>
            <h2 className="kc-section-heading mt-3 text-ink">
              Built for the person the case belongs to
            </h2>
            <p className="mt-4 max-w-[62ch] text-[15px] text-ink-secondary">
              Most legal software is built for firms first and everyone else
              never. Kala Court starts from the person who actually carries the
              matter, then gives lawyers the same room to work in.
            </p>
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

      {/* Plans */}
      <section className="kc-container py-16 md:py-24">
        <div className="max-w-2xl">
          <p className="eyebrow">Plans</p>
          <h2 className="kc-section-heading mt-3 text-ink">
            Bronze, Premium and Elite
          </h2>
          <p className="mt-4 max-w-[62ch] text-[15px] text-ink-secondary">
            Client plans set clear limits for matters, AI queries and storage.
            You can start on the free tier and move up when your workload
            demands it. Every plan states exactly what it includes.
          </p>
        </div>

        {plans.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-hairline-strong bg-elevated px-8 py-12 text-center text-sm text-ink-secondary">
            Plans are being finalised and will appear on the pricing page shortly.
          </div>
        ) : (
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {plans.map((plan) => (
              <div key={plan.id} className="kc-card p-6">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-display text-2xl text-ink">{plan.name}</h3>
                  <p className="text-sm font-medium text-ink tnum">
                    {formatMoney(plan.priceMonthly, plan.currency)}
                    <span className="text-ink-tertiary">/mo</span>
                  </p>
                </div>
                <p className="mt-1.5 text-xs text-ink-tertiary">{plan.tagline}</p>
                <ul className="mt-4 space-y-2">
                  {(JSON.parse(plan.features || '[]') as string[])
                    .slice(0, 4)
                    .map((feature) => (
                      <li key={feature} className="flex items-start gap-2 text-[13px] text-ink-secondary">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
                        {feature}
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl bg-surface border border-hairline p-6 sm:flex-row sm:items-center">
          <p className="max-w-[52ch] text-sm leading-relaxed text-ink-secondary">
            <ShieldCheck className="mr-2 inline h-4 w-4 text-gold" aria-hidden="true" />
            Lawyer fees are always separate from platform subscriptions and are
            agreed between you and your lawyer.
          </p>
          <Link
            href="/pricing"
            className="inline-flex shrink-0 items-center gap-2 text-sm font-medium text-gold hover:text-gold-hover kc-transition"
          >
            Compare all plans
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <CtaBand
        eyebrow="Get started"
        title="Bring your first matter under control this week."
        text="Register, create a matter, upload the documents you already have. The workspace does the rest of the explaining."
        primary={{ href: '/register', label: 'Create your workspace' }}
        secondary={{ href: '/find-a-lawyer', label: 'Browse the network' }}
      />
    </>
  )
}
