import type { Metadata } from 'next'
import Image from 'next/image'
import { Lock, ScrollText, Ban, ArrowRight, Scale, Globe, Landmark } from 'lucide-react'
import { PublicPageHero } from '@/components/public/public-page-hero'
import { CtaBand } from '@/components/public/cta-band'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Our vision',
  description:
    'Pakistan first, then GCC and UK, then global. Jurisdiction-aware design, access to justice goals and the principles that will not change.',
}

const EXPANSION_STAGES = [
  {
    label: 'Now',
    value: 'Pakistan',
    text: 'Pakistani courts, bar councils, practice areas and rupee pricing, configured natively rather than translated from somewhere else.',
  },
  {
    label: 'Next',
    value: 'GCC and UK',
    text: 'Jurisdictions with large Pakistani legal communities and comparable court structures: verification rules, currency and language per country.',
  },
  {
    label: 'Then',
    value: 'Global',
    text: 'The same operating system anywhere common law and civil law practice runs on paper. Urdu and Arabic interfaces and right-to-left layouts are part of the plan.',
  },
]

const PRINCIPLES = [
  {
    icon: Lock,
    title: 'Confidentiality is the product',
    text: 'Lawyer-client confidentiality is treated as an engineering requirement, not a policy paragraph. Matter access is participant-only, and platform staff do not browse customer content.',
  },
  {
    icon: ScrollText,
    title: 'Honest limitations',
    text: 'Every control is described as what it is: hashing proves integrity, not factual authenticity. Verification confirms credentials, not outcomes. We say what a feature does and does not prove.',
  },
  {
    icon: Ban,
    title: 'No fabricated data',
    text: 'The platform never invents statistics, case results or citations. Kala Intelligence refuses to fabricate laws, cases or judgments. Empty states say empty, not confident.',
  },
]

export default function VisionPage() {
  return (
    <>
      <PublicPageHero
        eyebrow="Our vision"
        title="Built in Islamabad. Ready for everywhere."
        description="Kala Court exists to give every participant in a legal matter the same thing courts promise: a record that is accurate, ordered and open to the people it concerns."
      />

      {/* Pakistan first */}
      <section className="kc-container pb-16 md:pb-24">
        <div className="kc-dark-panel overflow-hidden">
          <div className="grid lg:grid-cols-2">
            <div className="p-8 md:p-12">
              <p className="eyebrow text-gold-bright">Pakistan first</p>
              <h2 className="kc-section-heading mt-3 text-white">
                One country, configured properly
              </h2>
              <p className="mt-4 max-w-[56ch] text-[15px] leading-relaxed text-white/65">
                Pakistan is the first configured market, not a ceiling. Court
                structures, bar councils, practice areas, pricing in rupees and
                the first language of the interface are built around how legal
                work actually happens here. A platform that pretends every
                country is the same helps nobody.
              </p>
              <div className="mt-8 grid gap-3 sm:grid-cols-3">
                {[
                  { icon: Landmark, label: 'Courts', value: 'Pakistani procedure' },
                  { icon: Scale, label: 'Credentials', value: 'Bar council review' },
                  { icon: Globe, label: 'Pricing', value: 'Rupees, locally set' },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl border border-white/10 bg-white/5 p-4">
                    <item.icon className="h-4 w-4 text-gold-bright" aria-hidden="true" />
                    <p className="mt-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">
                      {item.label}
                    </p>
                    <p className="mt-1 text-[14px] font-medium text-white">{item.value}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative min-h-[280px] lg:border-l lg:border-white/10">
              <Image
                src="/photography/hero-columns.png"
                alt="Neoclassical courthouse columns in warm morning light"
                width={1344}
                height={768}
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Expansion */}
      <section className="border-y border-hairline bg-surface">
        <div className="kc-container py-16 md:py-24">
          <div className="max-w-2xl">
            <p className="eyebrow">The road ahead</p>
            <h2 className="kc-section-heading mt-3 text-ink">
              Jurisdiction-aware by design
            </h2>
            <p className="mt-4 max-w-[62ch] text-[15px] text-ink-secondary">
              Country is a configuration, not an afterthought. Jurisdiction,
              currency, bar verification requirements and language are set per
              market, so expansion means adding a legal module rather than
              translating a brochure.
            </p>
          </div>
          <div className="mt-10 grid gap-4 lg:grid-cols-3">
            {EXPANSION_STAGES.map((stage) => (
              <div key={stage.label} className="kc-card p-6 md:p-8">
                <p className="eyebrow">{stage.label}</p>
                <p className="mt-2 font-display text-[30px] leading-tight text-ink">
                  {stage.value}
                </p>
                <p className="mt-3 text-[14px] leading-relaxed text-ink-secondary">
                  {stage.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Access to justice */}
      <section className="kc-container py-16 md:py-24">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
          <div>
            <p className="eyebrow">Access to justice</p>
            <h2 className="kc-section-heading mt-3 text-ink">
              Visibility is the first right
            </h2>
          </div>
          <div className="kc-prose">
            <p className="text-[16px]">
              Most talk about access to justice focuses on the moment of hiring a
              lawyer. The daily problem starts earlier and is quieter: people do
              not know where their matter stands, what documents exist, or which
              deadline is next. A litigant who cannot see the file cannot
              participate in their own case.
            </p>
            <p className="mt-4 text-[16px]">
              Kala Court works on that layer first. A matter room that shows
              stage, hearings, deadlines and costs in one place changes what an
              ordinary person can do without assistance: organise documents,
              understand procedure through the library, draft permitted
              documents, and arrive at every consultation prepared. When
              representation is needed, verified lawyers with published fees are
              one request away, and the choice stays with the client.
            </p>
            <p className="mt-4 text-[16px]">
              The same structure serves the profession. A junior advocate with a
              phone and a Kala workspace runs a more orderly practice than one
              with a notebook and a filing cabinet. That is the access gap the
              platform is built to close.
            </p>
          </div>
        </div>
      </section>

      {/* What will not change */}
      <section className="border-y border-hairline bg-surface">
        <div className="kc-container py-16 md:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Non-negotiables</p>
            <h2 className="kc-section-heading mt-3 text-ink">
              What will not change
            </h2>
            <p className="mx-auto mt-4 max-w-[56ch] text-[15px] text-ink-secondary">
              Products evolve. These three commitments are load-bearing walls,
              and they are written down so they can be checked.
            </p>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {PRINCIPLES.map((principle) => (
              <div key={principle.title} className="kc-card kc-lift p-6 md:p-8">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-tint">
                  <principle.icon className="h-5 w-5 text-gold" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-display text-xl text-ink">{principle.title}</h3>
                <p className="mt-2.5 text-[14px] leading-relaxed text-ink-secondary">
                  {principle.text}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-10 rounded-2xl bg-elevated border border-hairline p-6 text-center">
            <p className="text-sm text-ink-secondary">
              The full detail behind these commitments lives in the security
              model.
            </p>
            <Link
              href="/security"
              className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-gold hover:text-gold-hover kc-transition"
            >
              Read the security model
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Join early"
        title="Help build the operating system this vision describes."
        text="Early users shape the roadmap directly: what breaks, what is missing and what matters most in daily legal work."
        primary={{ href: '/register', label: 'Create your workspace' }}
        secondary={{ href: '/about', label: 'Read about the platform' }}
      />
    </>
  )
}
