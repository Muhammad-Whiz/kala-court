import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowRight,
  Gavel,
  Shield,
  Heart,
  Home,
  Building2,
  Landmark,
  Briefcase,
  Globe,
  FileText,
  Scale,
  Network,
  FileWarning,
} from 'lucide-react'
import { PublicPageHero } from '@/components/public/public-page-hero'
import { CtaBand } from '@/components/public/cta-band'
import { PRACTICE_AREA_KEYS } from '@/lib/constants'

export const metadata: Metadata = {
  title: 'Practice areas',
  description:
    'Twelve practice areas on Kala Court, from civil litigation to cyber and data, with the work each one involves in the Pakistani legal context.',
}

const AREAS: { key: string; name: string; icon: React.ComponentType<{ className?: string }>; description: string }[] = [
  {
    key: PRACTICE_AREA_KEYS[0],
    name: 'Civil litigation',
    icon: Gavel,
    description:
      'Suits for recovery, injunctions, declarations and specific performance, from drafting the plaint through interim applications to final arguments. Work here means framing pleadings, managing written statements and evidence stages, and handling first and second appeals when a decree is challenged.',
  },
  {
    key: PRACTICE_AREA_KEYS[1],
    name: 'Criminal defence',
    icon: Shield,
    description:
      'Defence work across bail applications, trials before sessions courts and appeals. On Kala Court a lawyer prepares pre-arrest and post-arrest bail filings, builds the defence file in the vault and tracks remand dates and statement stages on the matter calendar.',
  },
  {
    key: PRACTICE_AREA_KEYS[2],
    name: 'Family law',
    icon: Heart,
    description:
      'Marriage, dissolution, custody, guardianship and maintenance matters before family courts. Typical work includes drafting petitions and replies, appearing at reconciliation and custody proceedings, and documenting settlements so the agreed terms are enforceable and on the record.',
  },
  {
    key: PRACTICE_AREA_KEYS[3],
    name: 'Property and land',
    icon: Home,
    description:
      'Title verification, transfer and mutation work, tenancy disputes and inheritance partitions. Lawyers examine revenue records, draft sale agreements and registered deeds, and litigate possession and title suits where negotiation fails.',
  },
  {
    key: PRACTICE_AREA_KEYS[4],
    name: 'Corporate and commercial',
    icon: Building2,
    description:
      'Company formation and registration, shareholder agreements, commercial contracts and regulatory compliance. On the platform this means drafting and comparing agreements, tracking filing obligations with the registrar, and managing disputes that grow out of commercial relationships.',
  },
  {
    key: PRACTICE_AREA_KEYS[5],
    name: 'Taxation',
    icon: Landmark,
    description:
      'Income tax, sales tax and FBR matters: notices, audits, refunds and appeals before appellate fora. Work includes preparing replies to show-cause notices, assembling record for assessments and handling appeals through the tribunal stages.',
  },
  {
    key: PRACTICE_AREA_KEYS[6],
    name: 'Labour and employment',
    icon: Briefcase,
    description:
      'Terminations, unpaid dues, workplace disputes and proceedings before labour courts. Lawyers draft employment terms and show-cause replies, file claims for wages and benefits, and represent parties through conciliation and adjudication.',
  },
  {
    key: PRACTICE_AREA_KEYS[7],
    name: 'Immigration',
    icon: Globe,
    description:
      'Visa applications, work permits, overseas employment documentation and cross-border family matters. The work is document-heavy and deadline-driven: assembling attested records, meeting submission windows and preparing responses when an application is questioned.',
  },
  {
    key: PRACTICE_AREA_KEYS[8],
    name: 'Intellectual property',
    icon: FileText,
    description:
      'Trademark search, filing and prosecution, copyright registration and enforcement against infringement. On Kala Court a lawyer manages the filing timeline, drafts oppositions and cease-and-desist notices, and maintains the record of registrations and renewals.',
  },
  {
    key: PRACTICE_AREA_KEYS[9],
    name: 'Constitutional and human rights',
    icon: Scale,
    description:
      'Writ petitions before high courts and the Supreme Court, challenges to unlawful state action and fundamental rights matters. Work means framing the question of law, assembling the factual record and arguing at short-cause hearings where procedure moves quickly.',
  },
  {
    key: PRACTICE_AREA_KEYS[10],
    name: 'Banking and finance',
    icon: Network,
    description:
      'Financing disputes, loan recovery, guarantees and regulatory matters touching banking law. Typical work includes drafting facility and security documents, issuing and answering recovery notices, and litigating enforcement before banking courts.',
  },
  {
    key: PRACTICE_AREA_KEYS[11],
    name: 'Cyber and data',
    icon: FileWarning,
    description:
      'Matters under PECA and related laws: online fraud, harassment, impersonation and data protection questions. Lawyers help preserve electronic evidence with integrity records, draft complaints to investigating officers and pursue remedies through the competent fora.',
  },
]

export default function PracticeAreasPage() {
  return (
    <>
      <PublicPageHero
        eyebrow="Practice areas"
        title="Twelve practice areas, covered from filing to appeal."
        description="The platform is organised around the work Pakistani courts and businesses actually generate. Each area carries its own document templates, procedural guides and specialist lawyers."
      >
        <nav aria-label="Practice area index" className="mt-8 flex flex-wrap gap-2">
          {AREAS.map((area) => (
            <a
              key={area.key}
              href={`#${area.key}`}
              className="rounded-full border border-hairline bg-elevated px-3.5 py-1.5 text-[12.5px] font-medium text-ink-secondary kc-transition hover:border-gold hover:text-gold"
            >
              {area.name}
            </a>
          ))}
        </nav>
      </PublicPageHero>

      {/* Areas */}
      <section className="kc-container pb-16 md:pb-24">
        <div className="grid gap-4 md:grid-cols-2">
          {AREAS.map((area) => (
            <article
              key={area.key}
              id={area.key}
              className="kc-card kc-lift scroll-mt-24 p-6 md:p-8"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold-tint">
                  <area.icon className="h-5 w-5 text-gold" aria-hidden="true" />
                </div>
                <h2 className="font-display text-[22px] leading-tight text-ink">
                  {area.name}
                </h2>
              </div>
              <p className="mt-4 text-[14px] leading-relaxed text-ink-secondary">
                {area.description}
              </p>
            </article>
          ))}
        </div>
        <div className="mt-10 rounded-2xl bg-surface border border-hairline p-6 md:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-[64ch] text-sm leading-relaxed text-ink-secondary">
              Whichever area your matter falls in, the workflow is the same:
              documents into the vault, deadlines on the calendar, and a
              verified lawyer engaged through the network when the matter needs
              one.
            </p>
            <Link
              href="/find-a-lawyer"
              className="inline-flex shrink-0 items-center gap-2 text-sm font-medium text-gold hover:text-gold-hover kc-transition"
            >
              Find a verified lawyer
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Start a matter"
        title="Pick your area and open the matter room."
        text="Create a workspace, choose the practice area that fits and start assembling the record. Specialists are one consultation away."
        primary={{ href: '/register', label: 'Create your workspace' }}
        secondary={{ href: '/find-a-lawyer', label: 'Browse the network' }}
      />
    </>
  )
}
