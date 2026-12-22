import type { Metadata } from 'next'
import Link from 'next/link'
import {
  KeyRound,
  History,
  Eye,
  FileText,
  Gauge,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  Lock,
  Database,
} from 'lucide-react'
import { PublicPageHero } from '@/components/public/public-page-hero'
import { CtaBand } from '@/components/public/cta-band'

export const metadata: Metadata = {
  title: 'Kala Vault',
  description:
    'Kala Vault: hashed uploads, version history, expiring share links, chain of custody and storage quotas for documents and evidence.',
}

const FEATURES = [
  {
    icon: KeyRound,
    title: 'Hashed uploads',
    text: 'Every document and evidence file is hashed with SHA-256 the moment it arrives. Re-verification compares the current bytes to the recorded hash at any time.',
  },
  {
    icon: History,
    title: 'Version history',
    text: 'Superseded drafts stay in order. A contract that changed three times keeps its history, so there is never a question of which version was which.',
  },
  {
    icon: Eye,
    title: 'Expiring share links',
    text: 'Share a document with an expiring, view-limited link instead of forwarding it into a chat where it lives forever without record.',
  },
  {
    icon: FileText,
    title: 'Chain of custody',
    text: 'Uploads, views, shares, exports, hash verifications and locks are recorded with actor, time and details. Reports are exportable for the record.',
  },
  {
    icon: Gauge,
    title: 'Storage quotas',
    text: 'Storage is metered per plan with a 10 MB cap per file. When a quota is reached, the platform says so plainly instead of failing an upload silently.',
  },
  {
    icon: Lock,
    title: 'Recorded access',
    text: 'Matter documents are visible only to the participants of that matter. Platform staff do not browse customer content.',
  },
]

const CUSTODY_ROWS = [
  { label: 'Receipt01.jpg', action: 'Uploaded', detail: 'Hash recorded', tone: 'text-verified' },
  { label: 'Receipt01.jpg', action: 'Viewed', detail: 'Matter participant', tone: 'text-white/80' },
  { label: 'Receipt01.jpg', action: 'Shared', detail: 'Link expires in 72h', tone: 'text-amber-400' },
  { label: 'Agreement_v3.pdf', action: 'Hash verified', detail: 'Unchanged since upload', tone: 'text-verified' },
  { label: 'Agreement_v3.pdf', action: 'Exported', detail: 'Custody report', tone: 'text-white/80' },
]

export default function VaultPage() {
  return (
    <>
      <PublicPageHero
        eyebrow="Kala Vault"
        title="Evidence that holds up."
        description="Upload photographs, video, audio and documents to matter-specific storage. Every file is hashed on arrival, every view and share is recorded, and chain-of-custody reports can be exported for court."
      >
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href="/register"
            className="inline-flex h-11 items-center rounded-full bg-primary px-7 text-sm font-medium text-primary-foreground kc-transition hover:bg-gold-hover"
          >
            Start using the vault
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/security"
            className="inline-flex h-11 items-center rounded-full border border-hairline-strong bg-elevated px-7 text-sm font-medium text-ink kc-transition hover:border-gold hover:text-gold"
          >
            Read the security model
          </Link>
        </div>
      </PublicPageHero>

      {/* Features + preview */}
      <section className="kc-container pb-16 md:pb-24">
        <div className="kc-dark-panel overflow-hidden">
          <div className="grid lg:grid-cols-[1.1fr_1fr]">
            <div className="p-8 md:p-12">
              <p className="eyebrow text-gold-bright">How the vault works</p>
              <h2 className="kc-section-heading mt-3 text-white">
                One file, one hash, one record
              </h2>
              <ul className="mt-8 space-y-5">
                {FEATURES.map((feature) => (
                  <li key={feature.title} className="flex items-start gap-3.5">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5">
                      <feature.icon className="h-3.5 w-3.5 text-gold-bright" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-[14px] font-medium text-white">{feature.title}</p>
                      <p className="mt-0.5 max-w-[54ch] text-[13px] leading-relaxed text-white/55">
                        {feature.text}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-dark-surface p-6 md:p-8 lg:border-l lg:border-white/10">
              <div className="rounded-2xl border border-white/10 bg-[#101216] p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">
                      Chain of custody
                    </p>
                    <p className="mt-1 font-display text-lg text-white">Matter KC-26-M4XQ7D</p>
                  </div>
                  <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
                    Intact
                  </span>
                </div>
                <div className="mt-5 space-y-0">
                  {CUSTODY_ROWS.map((row) => (
                    <div
                      key={`${row.label}-${row.action}`}
                      className="flex items-center justify-between border-b border-white/8 py-2.5 last:border-0"
                    >
                      <span className="max-w-[45%] truncate text-[13px] text-white/60">{row.label}</span>
                      <span className="flex items-center gap-3">
                        <span className="text-[13px] text-white/50">{row.action}</span>
                        <span className={`text-[12px] font-medium ${row.tone}`}>{row.detail}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <p className="mt-4 text-center text-[11px] text-white/35">
                Interface preview. Custody events are recorded in your workspace as files move.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Integrity vs authenticity */}
      <section className="border-y border-hairline bg-surface">
        <div className="kc-container py-16 md:py-24">
          <div className="mx-auto max-w-3xl">
            <p className="eyebrow text-center">The distinction that matters</p>
            <h2 className="kc-section-heading mt-3 text-center text-ink">
              Integrity is not authenticity
            </h2>
            <div className="kc-prose mt-8">
              <p className="text-[16px]">
                Hashing proves a file has not changed since upload. It does not
                prove factual authenticity. A SHA-256 hash can tell a court that
                the photograph you exported today is byte-for-byte the
                photograph you uploaded last month. It cannot tell anyone
                whether that photograph was staged, edited or manufactured
                before it reached the platform.
              </p>
              <p className="mt-4 text-[16px]">
                This is why Kala Court never claims otherwise. The vault gives
                you a defensible integrity record: when a file entered the
                system, who has touched it since and proof that its bytes are
                unchanged. Questions of authenticity belong to courts,
                witnesses and cross-examination, and any lawyer or platform
                that tells you a hash settles them is selling something the
                technology cannot deliver.
              </p>
            </div>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              <div className="kc-panel p-5">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-5 w-5 text-verified" aria-hidden="true" />
                  <p className="text-[14px] font-semibold text-ink">What hashing proves</p>
                </div>
                <p className="mt-2 text-[13px] leading-relaxed text-ink-secondary">
                  That file bytes are unchanged since the recorded upload.
                </p>
              </div>
              <div className="kc-panel p-5">
                <div className="flex items-center gap-2.5">
                  <Database className="h-5 w-5 text-crimson" aria-hidden="true" />
                  <p className="text-[14px] font-semibold text-ink">What hashing does not prove</p>
                </div>
                <p className="mt-2 text-[13px] leading-relaxed text-ink-secondary">
                  That the underlying photo or video is factually authentic or
                  unedited before upload.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Encryption honesty + security contact */}
      <section className="kc-container py-16 md:py-24">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="kc-card p-8">
            <Lock className="h-6 w-6 text-gold" aria-hidden="true" />
            <h2 className="mt-4 font-display text-xl text-ink">Where encryption stands</h2>
            <p className="mt-2.5 text-[14px] leading-relaxed text-ink-secondary">
              Traffic is TLS-encrypted. Files are stored under database access
              controls with hashing integrity. Client-side end-to-end encryption
              with user-held keys is designed and tracked in the roadmap, not
              yet enabled, and the platform does not claim at-rest end-to-end
              encryption today.
            </p>
            <Link
              href="/security"
              className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-gold hover:text-gold-hover kc-transition"
            >
              Full encryption statement
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="kc-card p-8">
            <ShieldCheck className="h-6 w-6 text-gold" aria-hidden="true" />
            <h2 className="mt-4 font-display text-xl text-ink">Found a security issue?</h2>
            <p className="mt-2.5 text-[14px] leading-relaxed text-ink-secondary">
              Report it through the contact page with the subject Security.
              We ask for responsible disclosure, acknowledge reports and will
              work with you to understand and fix the issue.
            </p>
            <Link
              href="/contact"
              className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-gold hover:text-gold-hover kc-transition"
            >
              Report through the contact page
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Get started"
        title="Put one document in the vault and check its hash."
        text="The fastest way to understand the vault is to upload a file, re-verify its hash and export the custody event. Everything else follows from that record."
        primary={{ href: '/register', label: 'Create your workspace' }}
        secondary={{ href: '/how-it-works', label: 'See how it fits together' }}
      />
    </>
  )
}
