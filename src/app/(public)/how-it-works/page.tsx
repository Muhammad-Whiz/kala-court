import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowRight,
  UserRound,
  Briefcase,
  Building2,
  CheckCircle2,
  FolderLock,
  MessagesSquare,
  CalendarDays,
  BrainCircuit,
  Archive,
} from 'lucide-react'
import { PublicPageHero } from '@/components/public/public-page-hero'
import { CtaBand } from '@/components/public/cta-band'

export const metadata: Metadata = {
  title: 'How it works',
  description:
    'A detailed walkthrough of Kala Court: create a workspace, open a matter, upload to the vault, engage a lawyer, track hearings, use Intelligence, then close and archive.',
}

const STEPS = [
  {
    step: '01',
    icon: UserRound,
    title: 'Create your workspace',
    text: 'Register in minutes with your name, email and country. Your personal legal profile, calendar and research library are ready immediately, with no card required.',
    details: [
      'Choose an individual or lawyer account at sign up',
      'Lawyers add bar council and enrolment details for verification',
      'A free tier lets you organise your first matter before any plan',
    ],
  },
  {
    step: '02',
    icon: Briefcase,
    title: 'Create a matter',
    text: 'Open a matter room for the case or task at hand. Each matter carries a reference number, jurisdiction, stage, participants and its own activity timeline from day one.',
    details: [
      'Reference numbers like KC-26-M4XQ7D are assigned automatically',
      'Track stage and priority as the matter progresses',
      'Add your lawyer later; they join as a matter participant',
    ],
  },
  {
    step: '03',
    icon: FolderLock,
    title: 'Upload to Kala Vault',
    text: 'Store agreements, court filings, photographs, video and audio in matter-specific storage. Every file is hashed on arrival and every access event is recorded.',
    details: [
      'SHA-256 hashing proves a file has not changed since upload',
      'Version history keeps superseded drafts in order',
      'Share with expiring, view-limited links instead of chat forwarding',
    ],
  },
  {
    step: '04',
    icon: MessagesSquare,
    title: 'Consult and engage a lawyer',
    text: 'Browse Kala Network, compare verified lawyers by specialisation, city and published fees, then request a consultation at a stated fee before any engagement.',
    details: [
      'Only lawyers whose bar credentials were reviewed appear in the network',
      'Consultations happen with the matter context attached',
      'Engagement terms and professional fees are agreed between you and the lawyer',
    ],
  },
  {
    step: '05',
    icon: CalendarDays,
    title: 'Track hearings and deadlines',
    text: 'Add hearings to the matter calendar and set deadlines for filings, responses and limitations. Reminders keep the whole record moving instead of relying on memory.',
    details: [
      'Court dates appear on a shared matter calendar',
      'Deadlines are visible to every participant of the matter',
      'Private client-lawyer messaging stays inside the matter room',
    ],
  },
  {
    step: '06',
    icon: BrainCircuit,
    title: 'Use Kala Intelligence',
    text: 'Ask questions in plain language, summarise documents, detect clauses, compare drafts, build chronologies and draft legal notices, with jurisdiction awareness and stated limits.',
    details: [
      'Every answer names its jurisdiction and sources',
      'It never invents laws, cases or citations',
      'When a question needs a licensed lawyer, it says so plainly',
    ],
  },
  {
    step: '07',
    icon: Archive,
    title: 'Close and archive',
    text: 'When the matter ends, close it with a complete record: documents, evidence, communications, invoices and the full activity timeline stay assembled and retrievable.',
    details: [
      'Chain-of-custody reports can be exported for the record',
      'Archived matters remain searchable in your workspace',
      'Nothing important ever lives only in a chat thread again',
    ],
  },
]

const AUDIENCES = [
  {
    icon: UserRound,
    title: 'For individuals',
    text: 'Organise personal legal matters, understand procedure through the library and engage verified counsel when a case needs it.',
    href: '/for-individuals',
    label: 'Individuals',
  },
  {
    icon: Briefcase,
    title: 'For lawyers',
    text: 'Run the whole practice on one system: consultations, matters, documents, time and billing, with verification that clients can check.',
    href: '/for-lawyers',
    label: 'Lawyers',
  },
  {
    icon: Building2,
    title: 'For firms',
    text: 'Shared matters across multiple lawyers, firm-level oversight and consistent records across every client and court.',
    href: '/for-law-firms',
    label: 'Law firms',
  },
]

export default function HowItWorksPage() {
  return (
    <>
      <PublicPageHero
        eyebrow="How it works"
        title="From first document to final hearing."
        description="Seven steps cover the life of a matter on Kala Court. Each one replaces a habit that currently depends on paper, phone calls or memory."
      />

      {/* Steps */}
      <section className="kc-container pb-16 md:pb-24">
        <div className="space-y-4">
          {STEPS.map((item) => (
            <div key={item.step} className="kc-panel overflow-hidden">
              <div className="grid gap-0 lg:grid-cols-[220px_1fr]">
                <div className="flex items-center gap-5 border-b border-hairline bg-elevated px-6 py-6 lg:flex-col lg:items-start lg:justify-center lg:border-b-0 lg:border-r lg:px-8">
                  <p className="font-display text-[44px] leading-none text-gold tnum">{item.step}</p>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-tint">
                    <item.icon className="h-5 w-5 text-gold" aria-hidden="true" />
                  </div>
                </div>
                <div className="px-6 py-7 lg:px-8">
                  <h2 className="font-display text-[24px] leading-tight text-ink">{item.title}</h2>
                  <p className="mt-3 max-w-[68ch] text-[15px] leading-relaxed text-ink-secondary">
                    {item.text}
                  </p>
                  <ul className="mt-5 space-y-2.5">
                    {item.details.map((detail) => (
                      <li key={detail} className="flex items-start gap-2.5 text-[13.5px] text-ink-secondary">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
                        {detail}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Who is it for */}
      <section className="border-y border-hairline bg-surface">
        <div className="kc-container py-16 md:py-24">
          <div className="max-w-2xl">
            <p className="eyebrow">Who it is for</p>
            <h2 className="kc-section-heading mt-3 text-ink">
              The same structure, three points of view
            </h2>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {AUDIENCES.map((audience) => (
              <Link
                key={audience.title}
                href={audience.href}
                className="kc-card kc-lift group p-6 md:p-8"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-tint">
                  <audience.icon className="h-5 w-5 text-gold" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-display text-xl text-ink">{audience.title}</h3>
                <p className="mt-2.5 text-[14px] leading-relaxed text-ink-secondary">
                  {audience.text}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-gold group-hover:text-gold-hover kc-transition">
                  {audience.label}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Start now"
        title="Your first matter can be organised today."
        text="Create a workspace, open a matter and upload one document. The structure explains itself from there."
        primary={{ href: '/register', label: 'Create your workspace' }}
        secondary={{ href: '/pricing', label: 'See the plans' }}
      />
    </>
  )
}
