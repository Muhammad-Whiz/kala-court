import type { Metadata } from 'next'
import Link from 'next/link'
import {
  KeyRound,
  ShieldCheck,
  FolderLock,
  BrainCircuit,
  Server,
  ShieldAlert,
  CheckCircle2,
  CircleAlert,
  Fingerprint,
} from 'lucide-react'
import { PublicPageHero } from '@/components/public/public-page-hero'
import { CtaBand } from '@/components/public/cta-band'

export const metadata: Metadata = {
  title: 'Security',
  description:
    'The Kala Court security model: authentication, authorisation, data protection, AI boundaries and infrastructure, stating what each control does and does not prove.',
}

const AUTHENTICATION_POINTS = [
  'Passwords are hashed with bcrypt (cost 12). Plaintext passwords are never stored or logged.',
  'Sessions are signed tokens stored in HttpOnly, SameSite=Lax cookies, Secure in production.',
  'Every session maps to a server-side record, so sessions can be listed per device and revoked instantly.',
  'Password reset revokes all sessions.',
  'Optional TOTP multi-factor authentication with code verification at setup and at login.',
  'Credential responses are generic to prevent account enumeration, and login failures are rate-limited.',
]

const AUTHORISATION_POINTS = [
  'Five roles: client, lawyer, firm admin, institution, admin.',
  'Users can never self-assign verified professional or admin status; verification runs through an admin review queue.',
  'Judicial and institutional participation is provisioned by administrators and is never a marketplace role. Judges cannot be hired through Kala Network.',
  'Matter access requires explicit participant membership, re-checked server-side for every read and write.',
  'The admin console is role-gated in middleware and again in each route handler.',
]

const INFRASTRUCTURE_POINTS = [
  'Application-level rate limiting on authentication and AI endpoints; edge-level limiting is a documented next step.',
  'Zod validation on every mutating endpoint; upload validation by size and MIME type, with a 10 MB per-file cap.',
  'Audit logging of authentication events, matter mutations, verification decisions and admin actions with actor, IP and user agent.',
  'Upload malware scanning is a documented integration point awaiting a scanning provider credential.',
  'Turso provides storage replication; point-in-time backup policy is tracked as an operational task.',
]

export default function SecurityPage() {
  return (
    <>
      <PublicPageHero
        eyebrow="Security model"
        title="Confidentiality is the product."
        description="Lawyer-client confidentiality is treated as a first-class engineering requirement, not a policy paragraph. This page states exactly what is implemented, and equally exactly what each control does and does not prove. No control is described as unbreakable, because nothing is."
      >
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-hairline bg-elevated px-4 py-2 text-[13px] font-medium text-ink-secondary">
            <Fingerprint className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            Published, not asserted
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-hairline bg-elevated px-4 py-2 text-[13px] font-medium text-ink-secondary">
            <CircleAlert className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            Limitations stated in the same breath
          </span>
        </div>
      </PublicPageHero>

      {/* Authentication + Authorisation */}
      <section className="border-y border-hairline bg-surface">
        <div className="kc-container py-16 md:py-24">
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-tint">
                  <KeyRound className="h-5 w-5 text-gold" aria-hidden="true" />
                </div>
                <h2 className="font-display text-[28px] text-ink">Authentication</h2>
              </div>
              <ul className="mt-6 space-y-3">
                {AUTHENTICATION_POINTS.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-[14px] leading-relaxed text-ink-secondary">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-tint">
                  <ShieldCheck className="h-5 w-5 text-gold" aria-hidden="true" />
                </div>
                <h2 className="font-display text-[28px] text-ink">Authorisation</h2>
              </div>
              <ul className="mt-6 space-y-3">
                {AUTHORISATION_POINTS.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-[14px] leading-relaxed text-ink-secondary">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Data protection, dark */}
      <section className="kc-container py-16 md:py-24">
        <div className="kc-dark-panel overflow-hidden">
          <div className="grid lg:grid-cols-[1.1fr_1fr]">
            <div className="p-8 md:p-12">
              <p className="eyebrow text-gold-bright">Data protection</p>
              <h2 className="kc-section-heading mt-3 text-white">
                The hashing honesty statement
              </h2>
              <div className="mt-6 space-y-4">
                <div className="rounded-xl border border-white/10 bg-white/5 p-5">
                  <p className="text-[14px] font-semibold text-emerald-300">What hashing proves</p>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-white/70">
                    That file bytes are unchanged since the recorded upload.
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-5">
                  <p className="text-[14px] font-semibold text-amber-300">What hashing does not prove</p>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-white/70">
                    That the underlying photo or video is factually authentic or
                    unedited before upload. The product states this distinction
                    to users and never claims otherwise.
                  </p>
                </div>
              </div>
              <p className="mt-6 max-w-[58ch] text-[14px] leading-relaxed text-white/60">
                Every document and evidence file is hashed with SHA-256 at
                upload, and re-verification compares the current bytes to the
                recorded hash. Chain-of-custody events record uploads, views,
                shares, exports, hash verifications and locks with actor, time
                and details, and reports are exportable.
              </p>
            </div>
            <div className="bg-dark-surface p-6 md:p-8 lg:border-l lg:border-white/10">
              <div className="rounded-2xl border border-white/10 bg-[#101216] p-6">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">
                  Encryption statement
                </p>
                <p className="mt-3 text-[13.5px] leading-relaxed text-white/70">
                  Traffic is TLS-encrypted. Files are stored under database
                  access controls with hashing integrity.
                </p>
                <p className="mt-3 text-[13.5px] leading-relaxed text-white/70">
                  Client-side end-to-end encryption with user-held keys, key
                  recovery and authorised AI access is designed but not yet
                  enabled; it will ship with its own documented key model.
                </p>
                <p className="mt-3 text-[13.5px] font-medium text-white">
                  We do not claim at-rest end-to-end encryption today.
                </p>
              </div>
              <div className="mt-4 rounded-2xl border border-white/10 bg-[#101216] p-6">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">
                  Storage facts
                </p>
                <div className="mt-3 space-y-0">
                  {[
                    { label: 'Transport', value: 'TLS in production' },
                    { label: 'Access control', value: 'Database-level, per matter' },
                    { label: 'Per-file cap', value: '10 MB' },
                    { label: 'Quotas', value: 'Enforced per plan' },
                  ].map((row) => (
                    <div key={row.label} className="flex items-center justify-between border-b border-white/8 py-2.5 last:border-0">
                      <span className="text-[13px] text-white/50">{row.label}</span>
                      <span className="text-[13px] font-medium text-gold-bright">{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* AI boundaries */}
      <section className="border-y border-hairline bg-surface">
        <div className="kc-container py-16 md:py-24">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-tint">
                  <BrainCircuit className="h-5 w-5 text-gold" aria-hidden="true" />
                </div>
                <h2 className="font-display text-[28px] text-ink">AI boundaries</h2>
              </div>
              <p className="mt-4 max-w-[52ch] text-[15px] text-ink-secondary">
                Kala Intelligence is constrained by instruction and by design,
                and the constraints are published rather than implied.
              </p>
            </div>
            <ul className="space-y-3">
              {[
                'Kala Intelligence instructs its models to distinguish legal information from legal advice.',
                'It cites identifiable sources for legal claims and states jurisdiction and date limitations.',
                'It refuses to fabricate laws, cases, judgments or citations.',
                'Confidential case content is not sent to third parties; the AI adapter is provider-independent and its configuration and credentials are server-side only.',
                'AI usage is metered per user and enforced against plan quotas.',
              ].map((point) => (
                <li key={point} className="kc-panel flex items-start gap-3 p-5 text-[14px] leading-relaxed text-ink-secondary">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Infrastructure */}
      <section className="kc-container py-16 md:py-24">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-tint">
                <Server className="h-5 w-5 text-gold" aria-hidden="true" />
              </div>
              <h2 className="font-display text-[28px] text-ink">Infrastructure</h2>
            </div>
            <ul className="mt-6 space-y-3">
              {INFRASTRUCTURE_POINTS.map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-[14px] leading-relaxed text-ink-secondary">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-tint">
                <FolderLock className="h-5 w-5 text-gold" aria-hidden="true" />
              </div>
              <h2 className="font-display text-[28px] text-ink">Privacy operations</h2>
            </div>
            <ul className="mt-6 space-y-3">
              {[
                'Account deletion erases user content through cascading database relations.',
                'Audit entries retain minimal actor fields for security integrity after deletion.',
                'Email addresses are used for authentication and product notices only.',
                'International data residency planning is tracked for the multi-country phase.',
              ].map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-[14px] leading-relaxed text-ink-secondary">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
            <div className="mt-8 rounded-2xl border border-hairline bg-elevated p-6">
              <p className="text-[13px] leading-relaxed text-ink-secondary">
                This page reflects the substance of the internal security model
                document and is updated when the model changes. Where a control
                is planned rather than implemented, the text says so.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Reporting */}
      <section className="border-y border-hairline bg-surface">
        <div className="kc-container py-16 md:py-24">
          <div className="kc-dark-panel overflow-hidden">
            <div className="flex flex-col gap-6 p-8 md:flex-row md:items-center md:justify-between md:p-12">
              <div className="max-w-2xl">
                <div className="flex items-center gap-3">
                  <ShieldAlert className="h-6 w-6 text-gold-bright" aria-hidden="true" />
                  <h2 className="font-display text-[28px] text-white">Reporting an issue</h2>
                </div>
                <p className="mt-4 max-w-[60ch] text-[14px] leading-relaxed text-white/65">
                  Security issues can be reported through the contact page with
                  the subject Security. We ask for responsible disclosure, will
                  acknowledge reports and will work with you to understand and
                  fix the issue. Do not include credentials or live data in the
                  report.
                </p>
              </div>
              <Link
                href="/contact"
                className="inline-flex h-11 shrink-0 items-center rounded-full bg-primary px-7 text-sm font-medium text-primary-foreground kc-transition hover:bg-gold-hover"
              >
                Report through the contact page
              </Link>
            </div>
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Trust, checked"
        title="Read the model, then check the product against it."
        text="Every claim on this page is verifiable in behaviour: revoke a session, verify a hash, export a custody report."
        primary={{ href: '/register', label: 'Create your workspace' }}
        secondary={{ href: '/vault', label: 'How the vault works' }}
      />
    </>
  )
}
