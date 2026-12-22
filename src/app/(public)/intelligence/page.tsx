import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import {
  MessagesSquare,
  FileText,
  FileSearch,
  GitCompare,
  History,
  Scale,
  FilePenLine,
  ShieldAlert,
  ArrowRight,
  CircleAlert,
  BookOpen,
} from 'lucide-react'
import { PublicPageHero } from '@/components/public/public-page-hero'
import { CtaBand } from '@/components/public/cta-band'

export const metadata: Metadata = {
  title: 'Kala Intelligence',
  description:
    'Kala Intelligence: jurisdiction-aware legal AI for question answering, summarisation, clause detection, comparison, chronology and notice drafting, with stated limits.',
}

const CAPABILITIES = [
  {
    icon: MessagesSquare,
    title: 'Legal question answering',
    text: 'Ask in plain language, in English or Urdu, and get a structured answer that names the applicable jurisdiction and the date limits of its research.',
  },
  {
    icon: FileText,
    title: 'Document summarisation',
    text: 'Turn a long agreement, judgment or filing into a working summary: parties, obligations, dates and what still needs a decision.',
  },
  {
    icon: FileSearch,
    title: 'Clause detection',
    text: 'Surface the operative clauses in a contract: indemnities, termination, jurisdiction, penalties, so you know what you signed before you sign the next one.',
  },
  {
    icon: GitCompare,
    title: 'Document comparison',
    text: 'Compare two drafts or versions and see what actually changed, instead of scrolling through a redlined PDF hunting for the difference.',
  },
  {
    icon: History,
    title: 'Chronology building',
    text: 'Feed in dated documents and scattered facts and receive a clean timeline of events, ordered and citable, ready for pleadings or hearings.',
  },
  {
    icon: Scale,
    title: 'Argument preparation',
    text: 'Map supporting points for a position, spot contradictions in the record and walk into a hearing with the structure already on paper.',
  },
  {
    icon: FilePenLine,
    title: 'Notice drafting',
    text: 'Draft legal notices from the facts of your matter as a first draft for review, whether by you or by the lawyer you engage.',
  },
]

const HONESTY_POINTS = [
  {
    title: 'Sources, or silence',
    text: 'Kala Intelligence cites identifiable sources for legal claims. Where it cannot verify a proposition against the research available to it, it says so instead of guessing.',
  },
  {
    title: 'It never invents citations',
    text: 'Laws, cases and judgments are never fabricated. If a citation cannot be grounded, the answer flags the gap rather than producing a plausible-looking reference.',
  },
  {
    title: 'Information, not advice',
    text: 'Kala Intelligence provides legal information and drafting assistance. Legal advice and representation come only from licensed lawyers you engage through the platform, and every response states when a question needs one.',
  },
  {
    title: 'Jurisdiction and recency limits',
    text: 'Answers name the jurisdiction they are given for and the period their research covers. Legal position change; the limits are stated rather than hidden.',
  },
]

export default function IntelligencePage() {
  return (
    <>
      <PublicPageHero
        eyebrow="Kala Intelligence"
        title="AI that knows its limits."
        description="Kala Intelligence answers legal questions with jurisdiction awareness, drafts notices, summarises documents, detects clauses and builds chronologies. Every response labels what it can and cannot stand behind."
      >
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href="/register"
            className="inline-flex h-11 items-center rounded-full bg-primary px-7 text-sm font-medium text-primary-foreground kc-transition hover:bg-gold-hover"
          >
            Try it in your workspace
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/library"
            className="inline-flex h-11 items-center rounded-full border border-hairline-strong bg-elevated px-7 text-sm font-medium text-ink kc-transition hover:border-gold hover:text-gold"
          >
            See the research library
          </Link>
        </div>
      </PublicPageHero>

      {/* Capabilities */}
      <section className="border-y border-hairline bg-surface">
        <div className="kc-container py-16 md:py-24">
          <div className="max-w-2xl">
            <p className="eyebrow">Capabilities</p>
            <h2 className="kc-section-heading mt-3 text-ink">
              Seven ways it earns its place
            </h2>
            <p className="mt-4 max-w-[62ch] text-[15px] text-ink-secondary">
              Kala Intelligence works on your matters' own documents and
              questions inside your workspace. Nothing is a party trick; every
              capability exists because a step of legal work was stuck on it.
            </p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((capability) => (
              <div key={capability.title} className="kc-card kc-lift p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-tint">
                  <capability.icon className="h-5 w-5 text-gold" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-[15px] font-semibold text-ink">{capability.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink-secondary">
                  {capability.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Honesty */}
      <section className="kc-container py-16 md:py-24">
        <div className="kc-dark-panel overflow-hidden">
          <div className="grid lg:grid-cols-2">
            <div className="p-8 md:p-12">
              <p className="eyebrow text-gold-bright">The honesty section</p>
              <h2 className="kc-section-heading mt-3 text-white">
                What it will and will not do
              </h2>
              <p className="mt-4 max-w-[56ch] text-[15px] leading-relaxed text-white/65">
                Legal AI fails dangerously when it bluffs. Kala Intelligence is
                instructed, and checked, to do the opposite: distinguish legal
                information from legal advice, cite identifiable sources, state
                jurisdiction and date limitations, and refuse to fabricate laws,
                cases, judgments or citations.
              </p>
              <ul className="mt-8 space-y-4">
                {HONESTY_POINTS.map((point) => (
                  <li key={point.title} className="border-t border-white/10 pt-4 first:border-t-0 first:pt-0">
                    <p className="text-[14px] font-semibold text-white">{point.title}</p>
                    <p className="mt-1 text-[13.5px] leading-relaxed text-white/60">
                      {point.text}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative min-h-[280px] bg-dark-surface lg:border-l lg:border-white/10">
              <Image
                src="/photography/dark-architecture.png"
                alt="Modern institutional building at dusk with warm interior lights"
                width={1152}
                height={864}
                className="h-full w-full object-cover opacity-90"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-6">
                <p className="text-[13px] leading-relaxed text-white/80">
                  Confidential case content is sent only to the configured AI
                  provider when you use Intelligence. Provider configuration and
                  credentials live server-side and are never part of your
                  matter data.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Usage limits */}
      <section className="border-y border-hairline bg-surface">
        <div className="kc-container py-16 md:py-24">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
            <div>
              <p className="eyebrow">Usage</p>
              <h2 className="kc-section-heading mt-3 text-ink">
                Metered, quota-bound, stated up front
              </h2>
            </div>
            <div className="space-y-4">
              <div className="kc-panel p-6">
                <div className="flex items-start gap-3">
                  <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
                  <p className="text-[14px] leading-relaxed text-ink-secondary">
                    Every plan includes a monthly quota of Intelligence queries:
                    50 on Bronze, 150 on Premium and 400 on Elite, with 200 and
                    600 on the two lawyer plans. Usage is metered per user and
                    enforced in the product, and the running count is visible in
                    your workspace.
                  </p>
                </div>
              </div>
              <div className="kc-panel p-6">
                <div className="flex items-start gap-3">
                  <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
                  <p className="text-[14px] leading-relaxed text-ink-secondary">
                    Intelligence draws on the platform's reviewed research
                    holdings rather than open scraping, which is why its claims
                    can carry sources. The library grows every week, and the
                    growth is visible on the{' '}
                    <Link href="/library" className="font-medium text-gold hover:text-gold-hover kc-transition">
                      library page
                    </Link>
                    .
                  </p>
                </div>
              </div>
              <div className="rounded-2xl border border-hairline bg-elevated p-6">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
                  <p className="text-[14px] leading-relaxed text-ink-secondary">
                    For the engineering detail behind these boundaries, read the{' '}
                    <Link href="/security" className="font-medium text-gold hover:text-gold-hover kc-transition">
                      security model
                    </Link>
                    . The AI boundaries section states exactly what is enforced
                    and what remains a design commitment.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Get started"
        title="Ask it your first legal question."
        text="Register a workspace and put Kala Intelligence against a document you are actually working on. Its limits will be as visible as its answers."
        primary={{ href: '/register', label: 'Create your workspace' }}
        secondary={{ href: '/pricing', label: 'Check plan quotas' }}
      />
    </>
  )
}
