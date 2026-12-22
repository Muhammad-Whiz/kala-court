import type { Metadata } from 'next'
import Link from 'next/link'
import {
  Landmark,
  FileSearch,
  FolderLock,
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
  Ban,
  ScrollText,
} from 'lucide-react'
import { PublicPageHero } from '@/components/public/public-page-hero'
import { CtaBand } from '@/components/public/cta-band'

export const metadata: Metadata = {
  title: 'For institutions',
  description:
    'Kala Court for institutions and judicial users: separate enrollment, document management and research tools, and a strict separation from the lawyer marketplace.',
}

const PILLARS = [
  {
    icon: FileSearch,
    title: 'Document management',
    text: 'Institutional documents are organised with the same structure the rest of the platform uses: hashed storage, version history and recorded access events, at the scale an institution requires.',
  },
  {
    icon: ScrollText,
    title: 'Research tools',
    text: 'The knowledge library and research surfaces are available to institutional accounts, so statutes, procedures and reference material sit beside the documents they explain.',
  },
  {
    icon: FolderLock,
    title: 'Access discipline',
    text: 'Institutional participation is provisioned by platform administrators through a separate enrollment process, with roles and permissions set deliberately rather than by self-service signup.',
  },
  {
    icon: ShieldAlert,
    title: 'Data honesty',
    text: 'Institutional users get the same reporting the rest of the platform lives by: what each control proves, what it does not prove, and where every limitation is stated.',
  },
]

export default function ForInstitutionsPage() {
  return (
    <>
      <PublicPageHero
        eyebrow="For institutions"
        title="Institutional tools, kept strictly apart."
        description="Courts, bar bodies and public institutions need document management and research infrastructure. Kala Court provides it under a separate enrollment process, with one rule that never moves: institutional and judicial roles are never part of the marketplace."
      />

      {/* The separation rule */}
      <section className="kc-container pb-16 md:pb-24">
        <div className="kc-dark-panel overflow-hidden">
          <div className="grid lg:grid-cols-[1.2fr_1fr]">
            <div className="p-8 md:p-12">
              <p className="eyebrow text-gold-bright">The rule</p>
              <h2 className="kc-section-heading mt-3 text-white">
                Judicial users are never hireable here
              </h2>
              <p className="mt-4 max-w-[60ch] text-[15px] leading-relaxed text-white/65">
                Institutional and judicial accounts exist to use platform tools:
                document management, research and records. They are provisioned
                by administrators and cannot be self-registered, purchased or
                upsold. Judges and judicial officers cannot be hired through
                Kala Network, cannot hold lawyer profiles, and cannot appear in
                any marketplace surface. This separation is structural, enforced
                in roles and API authorisation, and it will not be relaxed.
              </p>
              <ul className="mt-8 space-y-3.5">
                {[
                  'Separate enrollment handled by platform administrators',
                  'No marketplace profile, listing or engagement pathway',
                  'Roles checked server-side on every request, not just in the interface',
                  'The same audit logging as every other account type',
                ].map((point) => (
                  <li key={point} className="flex items-start gap-3 text-[14px] text-white/75">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold-bright" aria-hidden="true" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex items-center justify-center border-t border-white/10 bg-dark-surface p-8 md:p-12 lg:border-l lg:border-t-0">
              <div className="rounded-2xl border border-white/10 bg-[#101216] p-8 text-center">
                <Ban className="mx-auto h-8 w-8 text-crimson" aria-hidden="true" />
                <p className="mt-4 font-display text-xl text-white">
                  Not for hire
                </p>
                <p className="mx-auto mt-2 max-w-[30ch] text-[13px] leading-relaxed text-white/50">
                  Judicial and institutional accounts never appear in Kala
                  Network, at any tier, under any plan.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pillars */}
      <section className="border-y border-hairline bg-surface">
        <div className="kc-container py-16 md:py-24">
          <div className="max-w-2xl">
            <p className="eyebrow">What institutions get</p>
            <h2 className="kc-section-heading mt-3 text-ink">
              Tools for record-keeping bodies
            </h2>
            <p className="mt-4 max-w-[62ch] text-[15px] text-ink-secondary">
              Institutions are evaluated individually because their requirements
              differ: volumes, retention rules, security review and access
              models are agreed before any account is provisioned.
            </p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {PILLARS.map((pillar) => (
              <div key={pillar.title} className="kc-card kc-lift p-6 md:p-8">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-tint">
                  <pillar.icon className="h-5 w-5 text-gold" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-display text-xl text-ink">{pillar.title}</h3>
                <p className="mt-2.5 text-[14px] leading-relaxed text-ink-secondary">
                  {pillar.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Data honesty */}
      <section className="kc-container py-16 md:py-24">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="kc-card p-8 md:p-10">
            <Landmark className="h-8 w-8 text-gold" aria-hidden="true" />
            <h2 className="mt-5 font-display text-[28px] leading-tight text-ink">
              How enrollment works
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-ink-secondary">
              An institution writes to the platform team through the contact
              page and states its mandate, the kind of records it manages and
              the tools it needs. The team reviews the request, agrees scope
              and security expectations in writing, and provisions accounts
              through the administrative process. There is no self-service
              signup for institutional roles and no public plan to purchase.
            </p>
            <Link
              href="/contact"
              className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-gold hover:text-gold-hover kc-transition"
            >
              Start an institutional inquiry
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="kc-card p-8 md:p-10">
            <ShieldAlert className="h-8 w-8 text-gold" aria-hidden="true" />
            <h2 className="mt-5 font-display text-[28px] leading-tight text-ink">
              What we will not claim
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-ink-secondary">
              The platform publishes its security model rather than assurances.
              Hashing proves a file has not changed since upload and does not
              prove factual authenticity. Audit logs record access events but
              do not substitute for an institution's own oversight. Where a
              control is not yet implemented, the security page says so
              plainly, and institutional agreements are written against that
              same standard.
            </p>
            <Link
              href="/security"
              className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-gold hover:text-gold-hover kc-transition"
            >
              Read the security model
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Institutional inquiries"
        title="Write to the platform team."
        text="Describe your mandate and requirements through the contact page. Institutional conversations start with the separation rules on the table."
        primary={{ href: '/contact', label: 'Contact the team' }}
        secondary={{ href: '/security', label: 'Read the security model' }}
      />
    </>
  )
}
