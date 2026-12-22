import Link from 'next/link'
import Image from 'next/image'
import { db } from '@/lib/db'
import { SiteShell } from '@/components/kala/site-shell'
import { Button } from '@/components/ui/button'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Seal } from '@/components/kala/wordmark'
import {
  BrainCircuit,
  FolderLock,
  Scale,
  Gavel,
  Heart,
  Home,
  Building2,
  Landmark,
  Briefcase,
  Globe,
  FileWarning,
  ShieldCheck,
  Lock,
  FileSearch,
  ArrowRight,
  Shield,
  Search,
  MessagesSquare,
  FileText,
  Network,
  KeyRound,
  History,
  Eye,
  CheckCircle2,
} from 'lucide-react'
import { PRACTICE_AREA_KEYS } from '@/lib/constants'
import { formatMoney } from '@/lib/api-client'

export const dynamic = 'force-dynamic'

const PRACTICE_AREAS: { key: string; name: string; description: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: PRACTICE_AREA_KEYS[0], name: 'Civil litigation', description: 'Suits, injunctions, recovery matters and civil appeals.', icon: Gavel },
  { key: PRACTICE_AREA_KEYS[1], name: 'Criminal defence', description: 'Bail applications, trials and criminal appeals.', icon: Shield },
  { key: PRACTICE_AREA_KEYS[2], name: 'Family law', description: 'Marriage, divorce, custody and guardianship matters.', icon: Heart },
  { key: PRACTICE_AREA_KEYS[3], name: 'Property and land', description: 'Title disputes, transfers, tenancy and inheritance.', icon: Home },
  { key: PRACTICE_AREA_KEYS[4], name: 'Corporate and commercial', description: 'Company formation, contracts and compliance.', icon: Building2 },
  { key: PRACTICE_AREA_KEYS[5], name: 'Taxation', description: 'FBR matters, appeals and withholding advisory.', icon: Landmark },
  { key: PRACTICE_AREA_KEYS[6], name: 'Labour and employment', description: 'Terminations, workplace disputes and labour courts.', icon: Briefcase },
  { key: PRACTICE_AREA_KEYS[7], name: 'Immigration', description: 'Visas, work permits and cross-border family matters.', icon: Globe },
  { key: PRACTICE_AREA_KEYS[8], name: 'Intellectual property', description: 'Trademarks, copyrights and enforcement.', icon: FileText },
  { key: PRACTICE_AREA_KEYS[9], name: 'Constitutional and human rights', description: 'Writ petitions and fundamental rights matters.', icon: Scale },
  { key: PRACTICE_AREA_KEYS[10], name: 'Banking and finance', description: 'Financing disputes, recovery and regulatory matters.', icon: Network },
  { key: PRACTICE_AREA_KEYS[11], name: 'Cyber and data', description: 'PECA matters, online fraud and data protection.', icon: FileWarning },
]

const FAQ_ITEMS = [
  {
    q: 'What is Kala Court?',
    a: 'Kala Court is a legal operating system. It brings your matters, documents, evidence, communication and legal research into one secure workspace, and connects you to verified lawyers through Kala Network. It is technology for legal work, not a law firm.',
  },
  {
    q: 'Does Kala Court provide legal advice?',
    a: 'No. Kala Intelligence provides legal information and drafting assistance with clear limitations, and every response states whether a question needs a licensed lawyer. Legal advice and representation come only from lawyers you engage through the platform.',
  },
  {
    q: 'How are lawyers verified?',
    a: 'Lawyers submit their bar council or bar association enrolment details and professional credentials. Our verification team reviews each submission against the requirements of the relevant jurisdiction. Verified profiles carry a verification seal, and the credential type is shown on the profile.',
  },
  {
    q: 'Who can see my case documents and evidence?',
    a: 'Only you and the professionals you explicitly add to a matter. Kala Vault records every access event in a chain-of-custody log. Platform staff do not browse customer content, and confidential material is never sent to third-party AI providers without your action.',
  },
  {
    q: 'Which jurisdictions does Kala Court support?',
    a: 'Pakistan is the first configured market, with Pakistani courts, bar credentials and pricing in rupees. The platform is built for multi-country expansion: jurisdiction, currency and verification requirements are configured per country as Kala Court grows.',
  },
  {
    q: 'How do subscriptions work?',
    a: 'Client plans are Bronze at PKR 2,000 per month, Premium at PKR 3,499 per month and Elite at PKR 5,999 per month. Each plan sets clear limits for matters, AI queries and storage. Lawyer fees are always separate from platform subscriptions and are agreed between you and your lawyer.',
  },
  {
    q: 'Can I use Kala Court without hiring a lawyer?',
    a: 'Yes. Many people use Kala OS to organise documents, understand procedures through the legal library, draft permitted documents and track deadlines on their own. When you need representation, you can request consultations with verified lawyers.',
  },
  {
    q: 'Is my data encrypted?',
    a: 'Data is protected in transit with TLS and stored with access controls and audit logging. Files in Kala Vault are hashed for integrity verification, and hashing proves a file has not changed since upload. We publish our full security model and are explicit about what each control does and does not prove.',
  },
]

async function getHomepageData() {
  const [plans, verifiedLawyers, researchCount] = await Promise.all([
    db.subscriptionPlan.findMany({
      where: { audience: 'CLIENT', active: true },
      orderBy: { sortOrder: 'asc' },
    }),
    db.lawyerProfile.findMany({
      where: { verificationStatus: 'VERIFIED' },
      take: 3,
      include: { user: { select: { name: true } } },
      orderBy: { updatedAt: 'desc' },
    }),
    db.researchSource.count({ where: { status: 'PUBLISHED' } }),
  ])
  return { plans, verifiedLawyers, researchCount }
}

function ShowcaseRow({ label, value, tone }: { label: string; value: string; tone: 'gold' | 'emerald' | 'amber' | 'plain' }) {
  const toneClass = {
    gold: 'text-gold-bright',
    emerald: 'text-emerald-400',
    amber: 'text-amber-400',
    plain: 'text-white/80',
  }[tone]
  return (
    <div className="flex items-center justify-between border-b border-white/8 py-2.5 last:border-0">
      <span className="text-[13px] text-white/50">{label}</span>
      <span className={`text-[13px] font-medium ${toneClass}`}>{value}</span>
    </div>
  )
}

export default async function HomePage() {
  const { plans, verifiedLawyers, researchCount } = await getHomepageData()

  return (
    <SiteShell>
      {/* ============================ HERO ============================ */}
      <section className="relative overflow-hidden">
        <div className="kc-container pt-16 pb-14 md:pt-24 md:pb-20">
          <div className="max-w-3xl">
            <p className="eyebrow">The legal operating system</p>
            <h1 className="kc-hero-heading mt-4 text-ink">
              Justice, with clarity.
            </h1>
            <p className="mt-6 max-w-[58ch] text-[17px] leading-relaxed text-ink-secondary">
              Kala Court brings your entire legal life into one secure workspace:
              matters, documents, evidence, deadlines and communication. When you
              need representation, verified lawyers are one consultation away.
              Built first for Pakistan, designed for the world.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild size="lg" className="rounded-full px-7">
                <Link href="/register">
                  Create your workspace
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="rounded-full px-7">
                <Link href="/find-a-lawyer">Find a verified lawyer</Link>
              </Button>
            </div>
            <p className="mt-5 text-xs text-ink-tertiary">
              Free plan included. No card required. Your documents stay yours.
            </p>
          </div>

          <div className="relative mt-14 overflow-hidden rounded-3xl border border-hairline">
            <Image
              src="/photography/hero-columns.png"
              alt="Neoclassical courthouse columns in warm morning light"
              width={1344}
              height={768}
              className="h-[280px] w-full object-cover md:h-[420px]"
              priority
            />
            <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-4 bg-gradient-to-t from-black/70 to-transparent px-6 py-5">
              <p className="text-sm font-medium text-white">
                The discipline of the law, the clarity of modern software.
              </p>
              <div className="flex items-center gap-2">
                <Seal size={22} className="hidden sm:block" />
                <span className="text-xs uppercase tracking-[0.2em] text-white/80">
                  Est. Islamabad
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== DARK SHOWCASE ===================== */}
      <section className="kc-container pb-20">
        <div className="kc-dark-panel overflow-hidden">
          <div className="grid lg:grid-cols-[1.1fr_1fr]">
            <div className="p-8 md:p-12">
              <p className="eyebrow text-gold-bright">Kala OS</p>
              <h2 className="mt-3 font-display text-[32px] leading-tight text-white md:text-[40px]">
                One workspace for every matter
              </h2>
              <p className="mt-4 max-w-[52ch] text-[15px] leading-relaxed text-white/60">
                Matter rooms carry the full story of a case: reference number,
                jurisdiction, hearings, deadlines, documents, evidence, fees and a
                complete activity timeline. Clients see progress. Lawyers see
                everything they need to work. Nothing lives in a WhatsApp thread.
              </p>
              <ul className="mt-8 space-y-3.5">
                {[
                  'Automatic case reference numbers and stage tracking',
                  'Court hearing calendar with deadline reminders',
                  'Private client-lawyer messaging inside each matter',
                  'Task assignment between client, lawyer and team',
                ].map((point) => (
                  <li key={point} className="flex items-start gap-3 text-[14px] text-white/75">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold-bright" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>

            {/* Dashboard preview: honest, labelled product preview */}
            <div className="relative bg-dark-surface p-6 md:p-8 lg:border-l lg:border-white/10">
              <div className="rounded-2xl border border-white/10 bg-[#101216] p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">
                      Matter room
                    </p>
                    <p className="mt-1 font-display text-lg text-white tnum">KC-26-M4XQ7D</p>
                  </div>
                  <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
                    Active
                  </span>
                </div>
                <div className="mt-5 space-y-0">
                  <ShowcaseRow label="Civil recovery suit" value="Stage 3: Evidence" tone="gold" />
                  <ShowcaseRow label="Jurisdiction" value="Lahore" tone="plain" />
                  <ShowcaseRow label="Next hearing" value="Scheduled" tone="amber" />
                  <ShowcaseRow label="Open deadlines" value="2" tone="plain" />
                  <ShowcaseRow label="Documents in vault" value="14" tone="plain" />
                  <ShowcaseRow label="Integrity status" value="Hashes verified" tone="emerald" />
                </div>
              </div>
              <p className="mt-4 text-center text-[11px] text-white/35">
                Interface preview. Actual workspaces are created inside your account.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== PLATFORM INTRO ===================== */}
      <section className="border-y border-hairline bg-surface">
        <div className="kc-container py-20">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
            <div>
              <p className="eyebrow">Why Kala Court exists</p>
              <h2 className="kc-section-heading mt-3 text-ink">
                Legal work deserves better tools
              </h2>
            </div>
            <div className="kc-prose">
              <p className="text-[16px]">
                In Pakistan and across South Asia, most legal work still runs on
                paper files, verbal updates and scattered chats. Deadlines are
                missed because nobody tracked them. Evidence lives on phones with
                no integrity record. Clients wait weeks to learn what happened at
                a hearing.
              </p>
              <p className="mt-4 text-[16px]">
                Kala Court replaces that with structure. Every matter has one
                room. Every document has one home. Every action is recorded.
                Lawyers get a professional operating system instead of a notebook,
                and clients get visibility instead of anxiety.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== PRACTICE AREAS ===================== */}
      <section className="kc-container py-20">
        <div className="max-w-2xl">
          <p className="eyebrow">Legal services</p>
          <h2 className="kc-section-heading mt-3 text-ink">
            Twelve practice areas, covered from filing to appeal
          </h2>
          <p className="mt-4 max-w-[62ch] text-[15px] text-ink-secondary">
            The platform is organised around the work Pakistani courts and
            businesses actually generate. Each practice area carries its own
            document templates, procedural guides and specialist lawyers.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PRACTICE_AREAS.map((area) => (
            <Link
              key={area.key}
              href={`/practice-areas#${area.key}`}
              className="kc-card kc-lift group p-5"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-tint">
                <area.icon className="h-4.5 w-4.5 h-5 w-5 text-gold" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-[15px] font-semibold text-ink">{area.name}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-ink-secondary">
                {area.description}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* ===================== KALA OS BENTO ===================== */}
      <section className="border-y border-hairline bg-surface">
        <div className="kc-container py-20">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Kala OS</p>
            <h2 className="kc-section-heading mt-3 text-ink">
              Five systems, one account
            </h2>
            <p className="mx-auto mt-4 max-w-[56ch] text-[15px] text-ink-secondary">
              Kala Court is not a directory with a login page. It is a complete
              operating environment where each product plays a distinct role.
            </p>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            <div className="kc-card kc-lift p-6 md:col-span-2">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-tint">
                  <Briefcase className="h-5 w-5 text-gold" />
                </div>
                <div>
                  <h3 className="font-display text-xl text-ink">Kala Matters</h3>
                  <p className="text-xs text-ink-tertiary">Case management</p>
                </div>
              </div>
              <p className="mt-4 max-w-[62ch] text-sm leading-relaxed text-ink-secondary">
                Matter rooms with reference numbers, stages, hearings, deadlines,
                tasks and a full activity timeline. Clients and lawyers share the
                same source of truth with role-appropriate permissions.
              </p>
            </div>
            <div className="kc-card kc-lift p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-tint">
                  <Search className="h-5 w-5 text-gold" />
                </div>
                <div>
                  <h3 className="font-display text-xl text-ink">Kala Network</h3>
                  <p className="text-xs text-ink-tertiary">Lawyer marketplace</p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
                Verified lawyer discovery with specialisations, languages and
                fees shown up front. Consultations, engagements and reviews in
                one workflow.
              </p>
            </div>
            <div className="kc-card kc-lift p-6 md:col-span-2">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-tint">
                  <FolderLock className="h-5 w-5 text-gold" />
                </div>
                <div>
                  <h3 className="font-display text-xl text-ink">Kala Vault</h3>
                  <p className="text-xs text-ink-tertiary">Evidence and documents</p>
                </div>
              </div>
              <p className="mt-4 max-w-[62ch] text-sm leading-relaxed text-ink-secondary">
                Encrypted-at-rest storage with SHA-256 integrity hashing,
                version history, expiring share links and a recorded chain of
                custody for every piece of evidence. Hashing verifies a file has
                not changed since upload.
              </p>
            </div>
            <div className="kc-card kc-lift p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-tint">
                  <BrainCircuit className="h-5 w-5 text-gold" />
                </div>
                <div>
                  <h3 className="font-display text-xl text-ink">Kala Intelligence</h3>
                  <p className="text-xs text-ink-tertiary">Legal AI</p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
                Jurisdiction-aware legal answers, summarisation, clause detection
                and chronology building. Every response labels its limits.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== KALA INTELLIGENCE ===================== */}
      <section className="kc-container py-20">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="eyebrow">Kala Intelligence</p>
            <h2 className="kc-section-heading mt-3 text-ink">
              AI that knows its limits
            </h2>
            <p className="mt-4 max-w-[62ch] text-[15px] leading-relaxed text-ink-secondary">
              Kala Intelligence answers legal questions with jurisdiction
              awareness, drafts legal notices, summarises documents, detects
              clauses and builds case chronologies. It cites its sources, states
              its research limitations, and never invents cases or citations.
              When a matter needs a licensed lawyer, it says so plainly.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild className="rounded-full px-6">
                <Link href="/intelligence">Explore Kala Intelligence</Link>
              </Button>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { icon: MessagesSquare, title: 'Legal question answering', text: 'Ask in plain language, get structured answers with the applicable jurisdiction named.' },
              { icon: FileSearch, title: 'Document analysis', text: 'Summaries, clause detection and comparison across contracts and filings.' },
              { icon: History, title: 'Chronology building', text: 'Turn scattered facts and dated documents into a clean case timeline.' },
              { icon: Scale, title: 'Argument preparation', text: 'Map supporting points, spot contradictions and prepare for hearings.' },
            ].map((feature) => (
              <div key={feature.title} className="kc-panel kc-lift p-5">
                <feature.icon className="h-5 w-5 text-gold" />
                <h3 className="mt-3 text-[14px] font-semibold text-ink">{feature.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink-secondary">{feature.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===================== KALA VAULT ===================== */}
      <section className="bg-dark-canvas text-white">
        <div className="kc-container py-20">
          <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
            <div>
              <p className="eyebrow text-gold-bright">Kala Vault</p>
              <h2 className="kc-section-heading mt-3 text-white">
                Evidence that holds up
              </h2>
              <p className="mt-4 max-w-[62ch] text-[15px] leading-relaxed text-white/65">
                Upload photos, video, audio and documents to matter-specific
                storage. Every file is hashed on arrival, every view and share is
                recorded, and chain-of-custody reports can be exported for court.
                We are precise about what this proves: integrity, not factual
                authenticity.
              </p>
              <ul className="mt-8 space-y-3.5">
                {[
                  { icon: KeyRound, text: 'SHA-256 integrity hashing on every upload' },
                  { icon: History, text: 'Version history for documents' },
                  { icon: Eye, text: 'Expiring, view-limited share links' },
                  { icon: FileText, text: 'Chain-of-custody export for evidence records' },
                ].map((item) => (
                  <li key={item.text} className="flex items-center gap-3 text-[14px] text-white/75">
                    <item.icon className="h-4 w-4 shrink-0 text-gold-bright" />
                    {item.text}
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                <Button asChild variant="outline" className="rounded-full border-white/25 px-6 text-white hover:bg-white/10">
                  <Link href="/vault">How the vault works</Link>
                </Button>
              </div>
            </div>
            <div className="overflow-hidden rounded-2xl border border-white/10">
              <Image
                src="/photography/brass-detail.png"
                alt="Brass scales of justice detail against cream marble"
                width={1152}
                height={864}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ===================== HOW IT WORKS ===================== */}
      <section className="kc-container py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">How it works</p>
          <h2 className="kc-section-heading mt-3 text-ink">
            From first document to final hearing
          </h2>
        </div>
        <div className="mt-12 grid gap-4 md:grid-cols-4">
          {[
            { step: '01', title: 'Create your workspace', text: 'Register in minutes. Your personal legal profile, calendar and library are ready immediately.' },
            { step: '02', title: 'Organise your matter', text: 'Create a matter, upload documents and evidence to the vault, and set your deadlines.' },
            { step: '03', title: 'Engage verified counsel', text: 'Browse the network, compare lawyers, and request a consultation at a published fee.' },
            { step: '04', title: 'Track everything', text: 'Hearings, tasks, messages and invoices stay in the matter room until closure and archival.' },
          ].map((item) => (
            <div key={item.step} className="kc-card kc-lift p-6">
              <p className="font-display text-[28px] text-gold tnum">{item.step}</p>
              <h3 className="mt-3 text-[15px] font-semibold text-ink">{item.title}</h3>
              <p className="mt-2 text-[13px] leading-relaxed text-ink-secondary">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ===================== LAWYER DISCOVERY ===================== */}
      <section className="border-y border-hairline bg-surface">
        <div className="kc-container py-20">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl">
              <p className="eyebrow">Kala Network</p>
              <h2 className="kc-section-heading mt-3 text-ink">
                Verified lawyers, published fees
              </h2>
            </div>
            <Button asChild variant="outline" className="rounded-full shrink-0">
              <Link href="/find-a-lawyer">Browse the network</Link>
            </Button>
          </div>

          {verifiedLawyers.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-dashed border-hairline-strong bg-elevated px-8 py-14 text-center">
              <ShieldCheck className="mx-auto h-8 w-8 text-gold" />
              <h3 className="mt-4 font-display text-xl text-ink">
                The network is verifying its first advocates
              </h3>
              <p className="mx-auto mt-2 max-w-[52ch] text-sm text-ink-secondary">
                Kala Court only displays lawyers whose bar credentials have been
                reviewed. Verified profiles appear here as soon as verification
                completes. Register as a lawyer to submit your credentials now.
              </p>
              <Button asChild variant="outline" className="mt-6 rounded-full">
                <Link href="/register?role=LAWYER">Join as a lawyer</Link>
              </Button>
            </div>
          ) : (
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {verifiedLawyers.map((lawyer) => (
                <Link key={lawyer.id} href={`/lawyers/${lawyer.slug}`} className="kc-card kc-lift p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-dark-canvas font-display text-lg text-gold-bright">
                      {lawyer.user.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-[15px] font-semibold text-ink">{lawyer.user.name}</p>
                      <p className="text-xs text-ink-tertiary">
                        {[lawyer.city, lawyer.country].filter(Boolean).join(', ') || lawyer.licenseCountry}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="rounded-full bg-verified-tint px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-verified">
                      Verified
                    </span>
                    <span className="text-sm font-medium text-ink tnum">
                      {lawyer.consultationFee > 0
                        ? `${formatMoney(lawyer.consultationFee, lawyer.currency)} consultation`
                        : 'Fees on request'}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ===================== PRICING ===================== */}
      <section className="kc-container py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">Plans</p>
          <h2 className="kc-section-heading mt-3 text-ink">
            Clear plans, enforced limits, no surprises
          </h2>
          <p className="mx-auto mt-4 max-w-[56ch] text-[15px] text-ink-secondary">
            Every plan states exactly what it includes. Lawyer fees are always
            separate from platform subscriptions.
          </p>
        </div>

        {plans.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-hairline-strong bg-elevated px-8 py-12 text-center text-sm text-ink-secondary">
            Plans are being finalised and will appear here shortly.
          </div>
        ) : (
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {plans.map((plan, index) => {
              const features = JSON.parse(plan.features || '[]') as string[]
              const highlighted = index === 1
              return (
                <div
                  key={plan.id}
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
                  <ul className="mt-6 flex-1 space-y-2.5">
                    {features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5 text-[13px] text-ink-secondary">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <Button
                    asChild
                    className="mt-6 rounded-full"
                    variant={highlighted ? 'default' : 'outline'}
                  >
                    <Link href={`/register?plan=${plan.key.toLowerCase()}`}>
                      Start with {plan.name}
                    </Link>
                  </Button>
                </div>
              );
            })}
          </div>
        )}
        <p className="mt-6 text-center text-xs text-ink-tertiary">
          Research library currently holds {researchCount} published reference entries and grows every week.
        </p>
      </section>

      {/* ===================== SECURITY ===================== */}
      <section className="border-y border-hairline bg-surface">
        <div className="kc-container py-20">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
            <div>
              <p className="eyebrow">Security and privacy</p>
              <h2 className="kc-section-heading mt-3 text-ink">
                Confidentiality is the product
              </h2>
              <p className="mt-4 max-w-[52ch] text-[15px] text-ink-secondary">
                Lawyer-client confidentiality is treated as a first-class
                engineering requirement, not a policy paragraph.
              </p>
              <Link href="/security" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-gold hover:text-gold-hover kc-transition">
                Read the security model
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { title: 'Session security', text: 'HttpOnly session cookies, revocable device sessions and optional TOTP two factor authentication.' },
                { title: 'Least privilege', text: 'Role-based access with matter-level permissions. Nobody sees a matter they are not a participant in.' },
                { title: 'Audit logging', text: 'Authentication events, matter changes and evidence access are recorded with actor, time and origin.' },
                { title: 'Honest limitations', text: 'We state what hashing proves and what it does not. No security theatre, no impossible promises.' },
              ].map((item) => (
                <div key={item.title} className="kc-card kc-lift p-5">
                  <Lock className="h-5 w-5 text-gold" />
                  <h3 className="mt-3 text-[14px] font-semibold text-ink">{item.title}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-ink-secondary">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===================== INTERNATIONAL VISION ===================== */}
      <section className="kc-container py-20">
        <div className="kc-dark-panel overflow-hidden">
          <div className="grid lg:grid-cols-2">
            <div className="p-8 md:p-12">
              <p className="eyebrow text-gold-bright">The road ahead</p>
              <h2 className="kc-section-heading mt-3 text-white">
                Built in Islamabad. Ready for everywhere.
              </h2>
              <p className="mt-4 max-w-[56ch] text-[15px] leading-relaxed text-white/65">
                Pakistan is the first configured market, not a ceiling. Jurisdiction,
                currency, bar verification and language are configured per country.
                Urdu and Arabic interfaces, right-to-left layouts and country legal
                modules are part of the product roadmap.
              </p>
              <div className="mt-8 grid gap-3 sm:grid-cols-3">
                {[
                  { label: 'Now', value: 'Pakistan' },
                  { label: 'Next', value: 'GCC and UK' },
                  { label: 'Then', value: 'Global' },
                ].map((stage) => (
                  <div key={stage.label} className="rounded-xl border border-white/10 bg-white/5 p-4">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">
                      {stage.label}
                    </p>
                    <p className="mt-1.5 text-[15px] font-medium text-white">{stage.value}</p>
                  </div>
                ))}
              </div>
              <Link href="/vision" className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-gold-bright hover:text-white kc-transition">
                Read our vision
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="relative min-h-[280px] lg:border-l lg:border-white/10">
              <Image
                src="/photography/dark-architecture.png"
                alt="Modern institutional building at dusk with warm interior lights"
                width={1152}
                height={864}
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ===================== FAQ ===================== */}
      <section className="kc-container pb-24">
        <div className="mx-auto max-w-3xl">
          <div className="text-center">
            <p className="eyebrow">Questions</p>
            <h2 className="kc-section-heading mt-3 text-ink">Frequently asked</h2>
          </div>
          <Accordion type="single" collapsible className="mt-10">
            {FAQ_ITEMS.map((item, index) => (
              <AccordionItem key={item.q} value={`item-${index}`}>
                <AccordionTrigger className="text-left text-[15px] font-medium text-ink hover:text-gold hover:no-underline">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="text-[14px] leading-relaxed text-ink-secondary">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <div className="mt-10 rounded-2xl bg-surface p-6 text-center">
            <p className="text-sm text-ink-secondary">
              Still deciding? The overview takes three minutes.
            </p>
            <Button asChild variant="outline" className="mt-4 rounded-full">
              <Link href="/how-it-works">See how the platform works</Link>
            </Button>
          </div>
        </div>
      </section>
    </SiteShell>
  )
}
