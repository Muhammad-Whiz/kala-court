import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { CheckCircle2, ShieldCheck, ArrowRight, FileWarning, FolderLock, BrainCircuit, Scale } from 'lucide-react'
import { PublicPageHero } from '@/components/public/public-page-hero'
import { CtaBand } from '@/components/public/cta-band'
import { Seal } from '@/components/kala/wordmark'

export const metadata: Metadata = {
  title: 'About',
  description:
    'Why Kala Court exists, what it is and is not, how lawyer verification works and how the team behind it operates.',
}

export default function AboutPage() {
  return (
    <>
      <PublicPageHero
        eyebrow="About"
        title="Legal work deserves software built like a court record."
        description="Kala Court is a legal operating system: one workspace where matters, documents, evidence, deadlines and communication live together. It is built by a small team in Islamabad, with lawyers reviewing every legal surface."
      >
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-hairline bg-elevated px-4 py-2 text-[13px] font-medium text-ink-secondary">
            <Scale className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            Technology, not a law firm
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-hairline bg-elevated px-4 py-2 text-[13px] font-medium text-ink-secondary">
            <ShieldCheck className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            Verification before visibility
          </span>
        </div>
      </PublicPageHero>

      {/* Story */}
      <section className="border-y border-hairline bg-surface">
        <div className="kc-container py-16 md:py-24">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
            <div>
              <p className="eyebrow">The story</p>
              <h2 className="kc-section-heading mt-3 text-ink">
                Why the platform exists
              </h2>
            </div>
            <div className="kc-prose">
              <p className="text-[16px]">
                Across Pakistan, most legal work still runs on paper files,
                verbal updates and scattered chats. A case file is a physical
                bundle that lives in one place. Deadlines are missed because
                nobody tracked them. Evidence lives on phones with no integrity
                record. Clients wait weeks to learn what happened at a hearing.
              </p>
              <p className="mt-4 text-[16px]">
                None of this is the fault of the people working inside the
                system. It is the fault of the tooling. When the file is paper,
                every update is a phone call. When the record is verbal, every
                dispute is a memory contest.
              </p>
              <p className="mt-4 text-[16px]">
                Kala Court started from a simple conviction: if banking, medicine
                and logistics can be run on structured software, legal work can
                be too. Every matter has one room. Every document has one home.
                Every action is recorded.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* What it is */}
      <section className="kc-container py-16 md:py-24">
        <div className="kc-dark-panel overflow-hidden">
          <div className="grid lg:grid-cols-2">
            <div className="p-8 md:p-12">
              <p className="eyebrow text-gold-bright">What it is</p>
              <h2 className="kc-section-heading mt-3 text-white">
                An operating system, not a law firm
              </h2>
              <p className="mt-4 max-w-[56ch] text-[15px] leading-relaxed text-white/65">
                Kala Court does not employ advocates, does not represent parties
                and does not give legal advice. It is the environment in which
                legal work happens: matter rooms, a hashed evidence vault, legal
                AI that states its limits, a research library and a network of
                verified lawyers you choose to engage.
              </p>
              <ul className="mt-8 space-y-3.5">
                {[
                  {
                    icon: FolderLock,
                    text: 'Kala Vault: documents and evidence with SHA-256 integrity hashing and a chain-of-custody log',
                  },
                  {
                    icon: BrainCircuit,
                    text: 'Kala Intelligence: legal information and drafting assistance that cites sources and states limits',
                  },
                  {
                    icon: ShieldCheck,
                    text: 'Kala Network: lawyers listed only after bar credential review, with fees published up front',
                  },
                ].map((item) => (
                  <li key={item.text} className="flex items-start gap-3 text-[14px] text-white/75">
                    <item.icon className="mt-0.5 h-4 w-4 shrink-0 text-gold-bright" aria-hidden="true" />
                    {item.text}
                  </li>
                ))}
              </ul>
              <p className="mt-8 text-[13px] leading-relaxed text-white/40">
                When a matter needs representation, the platform connects you to
                lawyers you choose. The engagement, the fees and the conduct of
                the case stay between you and them.
              </p>
            </div>
            <div className="relative min-h-[280px] lg:border-l lg:border-white/10">
              <Image
                src="/photography/brass-detail.png"
                alt="Brass scales of justice detail against cream marble"
                width={1152}
                height={864}
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Verification */}
      <section className="border-y border-hairline bg-surface">
        <div className="kc-container py-16 md:py-24">
          <div className="max-w-2xl">
            <p className="eyebrow">Trust</p>
            <h2 className="kc-section-heading mt-3 text-ink">
              How lawyer verification works
            </h2>
            <p className="mt-4 max-w-[62ch] text-[15px] text-ink-secondary">
              Anyone can claim to be an advocate on the internet. Kala Court
              requires evidence before a lawyer profile becomes visible, and it
              states plainly what a verification seal means.
            </p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-4">
            {[
              {
                step: '01',
                title: 'Submission',
                text: 'A registering lawyer submits bar council or bar association enrolment details and professional credentials.',
              },
              {
                step: '02',
                title: 'Review',
                text: 'The verification team reviews the submission against the requirements of the relevant jurisdiction.',
              },
              {
                step: '03',
                title: 'Seal',
                text: 'Verified profiles carry a verification seal, and the credential type is shown on the profile.',
              },
              {
                step: '04',
                title: 'Meaning',
                text: 'Verification confirms credentials were reviewed. It is not a guarantee of any case outcome.',
              },
            ].map((item) => (
              <div key={item.step} className="kc-panel p-6">
                <p className="font-display text-[26px] text-gold tnum">{item.step}</p>
                <h3 className="mt-3 text-[15px] font-semibold text-ink">{item.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-ink-secondary">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team + roadmap */}
      <section className="kc-container py-16 md:py-24">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="kc-card p-8 md:p-10">
            <Seal size={34} className="text-gold" />
            <h2 className="mt-5 font-display text-[28px] leading-tight text-ink">
              The team approach
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-ink-secondary">
              Kala Court is built by a small engineering team in Islamabad,
              working alongside legal reviewers who check the substance of
              everything the platform publishes: practice area content, library
              entries, procedural guides and the wording of AI limitations. The
              team is deliberately small and deliberately close to its first
              users, so problems surface early and fixes ship quickly.
            </p>
            <ul className="mt-6 space-y-3">
              {[
                'Engineers build and run the platform infrastructure',
                'Legal reviewers check jurisdiction substance before release',
                'The verification team reviews every lawyer submission by hand',
              ].map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-[14px] text-ink-secondary">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
          <div className="kc-card p-8 md:p-10">
            <FileWarning className="h-8 w-8 text-gold" aria-hidden="true" />
            <h2 className="mt-5 font-display text-[28px] leading-tight text-ink">
              An honest roadmap
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-ink-secondary">
              The roadmap is public about what exists and what does not. Online
              payment is being connected: until it is, subscriptions are recorded
              as awaiting payment. Email delivery is not connected on this
              deployment. End-to-end encryption with user-held keys is designed
              and tracked, not yet enabled. We would rather ship fewer things
              properly than claim more than is true.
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
        eyebrow="Get started"
        title="Open a workspace and see the structure for yourself."
        text="Registration takes minutes. Your documents stay yours, and the free tier lets you organise a first matter before any plan."
        primary={{ href: '/register', label: 'Create your workspace' }}
        secondary={{ href: '/how-it-works', label: 'See how it works' }}
      />
    </>
  )
}
