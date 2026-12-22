import type { Metadata } from 'next'
import Link from 'next/link'
import {
  Users,
  Briefcase,
  FolderLock,
  BarChart3,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  Clock,
} from 'lucide-react'
import { PublicPageHero } from '@/components/public/public-page-hero'
import { CtaBand } from '@/components/public/cta-band'

export const metadata: Metadata = {
  title: 'For law firms',
  description:
    'Firm workspaces on Kala Court: multiple lawyers, shared matters, firm-level oversight and consistent records. Firm plans are in preparation.',
}

const CAPABILITIES = [
  {
    icon: Users,
    title: 'One firm, one workspace',
    text: 'Partners, associates and support staff work inside a shared firm environment instead of separate accounts and forwarded attachments.',
  },
  {
    icon: Briefcase,
    title: 'Shared matters, clear roles',
    text: 'A matter can carry a responsible partner, working associates and a paralegal, each with role-appropriate access to documents and communication.',
  },
  {
    icon: FolderLock,
    title: 'A single document discipline',
    text: 'Every filing, draft and evidence item lives in hashed matter storage with version history, so the firm record is consistent regardless of who saved it.',
  },
  {
    icon: BarChart3,
    title: 'Firm-level oversight',
    text: 'Partners see matter load, hearing calendars, deadlines and billing position across the firm instead of reconstructing them from individual diaries.',
  },
]

const FIRM_POINTS = [
  'Consistent matter records across every client and court',
  'Deadlines visible to the responsible team, not one person',
  'Clients receive updates from the matter room, not from memory',
  'Time entries and invoices organised under firm structures',
]

export default function ForLawFirmsPage() {
  return (
    <>
      <PublicPageHero
        eyebrow="For law firms"
        title="The firm file room, without the file room."
        description="A firm runs on coordination: who holds which matter, what is due this week, what has been billed and what the client was told. Kala Court turns that coordination into software that every member of the firm works inside."
      >
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href="/contact"
            className="inline-flex h-11 items-center rounded-full bg-primary px-7 text-sm font-medium text-primary-foreground kc-transition hover:bg-gold-hover"
          >
            Talk to the team about your firm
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

      {/* The firm story */}
      <section className="border-y border-hairline bg-surface">
        <div className="kc-container py-16 md:py-24">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
            <div>
              <p className="eyebrow">The firm story</p>
              <h2 className="kc-section-heading mt-3 text-ink">
                Built for how firms actually divide work
              </h2>
              <p className="mt-4 max-w-[52ch] text-[15px] text-ink-secondary">
                A chamber of several advocates is not one lawyer multiplied. It
                is a small institution with its own risks: the associate who
                leaves with the diary, the deadline only one person knew about,
                the partner who cannot see what was promised to the client.
              </p>
            </div>
            <div className="kc-prose">
              <p className="text-[16px]">
                On Kala Court, the firm opens a workspace and adds its lawyers.
                Matters belong to the firm and are staffed by people, so a
                matter does not leave when an advocate does. Handovers become a
                record transfer, not a reconstruction from memory and
                notebooks.
              </p>
              <p className="mt-4 text-[16px]">
                Every matter keeps its own timeline: hearings, filings,
                documents, messages and invoices in sequence. Partners get the
                oversight they need for supervision and quality; associates get
                the structure that keeps junior practice organised from the
                first day.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section className="kc-container py-16 md:py-24">
        <div className="max-w-2xl">
          <p className="eyebrow">Capabilities</p>
          <h2 className="kc-section-heading mt-3 text-ink">
            What a firm workspace adds
          </h2>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {CAPABILITIES.map((item) => (
            <div key={item.title} className="kc-card kc-lift p-6 md:p-8">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-tint">
                <item.icon className="h-5 w-5 text-gold" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-xl text-ink">{item.title}</h3>
              <p className="mt-2.5 text-[14px] leading-relaxed text-ink-secondary">
                {item.text}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-10 kc-panel p-6 md:p-8">
          <h3 className="text-[15px] font-semibold text-ink">What the firm record gives you</h3>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {FIRM_POINTS.map((point) => (
              <li key={point} className="flex items-start gap-2.5 text-[14px] text-ink-secondary">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Honest launch note */}
      <section className="border-y border-hairline bg-surface">
        <div className="kc-container py-16 md:py-24">
          <div className="kc-dark-panel overflow-hidden">
            <div className="p-8 md:p-12">
              <p className="eyebrow text-gold-bright">Availability</p>
              <h2 className="kc-section-heading mt-3 text-white">
                Firm plans are in preparation
              </h2>
              <p className="mt-4 max-w-[64ch] text-[15px] leading-relaxed text-white/65">
                Firm workspaces with multi-lawyer roles and firm-level billing are
                being designed now and are not open for subscription yet. This
                page describes what they will do, not what can be purchased
                today. When firm plans launch, they will appear on the pricing
                page with stated limits, like every other plan.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-[13px] font-medium text-white/80">
                  <Clock className="h-3.5 w-3.5 text-gold-bright" aria-hidden="true" />
                  Status: in preparation
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-[13px] font-medium text-white/80">
                  <ShieldCheck className="h-3.5 w-3.5 text-gold-bright" aria-hidden="true" />
                  Individual lawyer plans are available now
                </span>
              </div>
              <p className="mt-6 max-w-[60ch] text-[13px] leading-relaxed text-white/40">
                Firms that register their interest now are contacted first when
                firm workspaces open, and their workflow needs shape the
                specification. Interest is registered through the contact page
                with no commitment.
              </p>
            </div>
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Talk to us"
        title="Tell us how your firm divides its work."
        text="Write to the platform team through the contact page. Firms with the clearest workflows will be first in line when firm plans open."
        primary={{ href: '/contact', label: 'Contact the team' }}
        secondary={{ href: '/pricing', label: 'See current plans' }}
      />
    </>
  )
}
