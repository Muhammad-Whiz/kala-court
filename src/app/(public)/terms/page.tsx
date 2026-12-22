import type { Metadata } from 'next'
import Link from 'next/link'
import { PublicPageHero } from '@/components/public/public-page-hero'
import { CtaBand } from '@/components/public/cta-band'

export const metadata: Metadata = {
  title: 'Terms and conditions',
  description:
    'The terms that govern use of Kala Court: the service is technology, not a law firm, with honest treatment of verification, billing and liability.',
}

const SECTIONS = [
  {
    id: 'nature',
    title: '1. What the service is',
    blocks: [
      {
        heading: 'Technology, not a law firm',
        text: 'Kala Court is legal technology: software for organising matters, documents, evidence, communication and research, plus a network through which verified lawyers offer their services. Kala Court Technologies is not a law firm, does not employ advocates for client work, does not represent parties and is not regulated as a provider of legal services.',
      },
    ],
  },
  {
    id: 'advice',
    title: '2. No legal advice',
    blocks: [
      {
        heading: 'Information and drafting assistance only',
        text: 'Kala Intelligence provides legal information and drafting assistance with stated limitations. Nothing on the platform, in the library or in an Intelligence response constitutes legal advice, and no lawyer-client relationship is created with Kala Court by using the platform. For advice, representation or the conduct of a case, engage a licensed lawyer.',
      },
    ],
  },
  {
    id: 'engagement',
    title: '3. Lawyer engagement',
    blocks: [
      {
        heading: 'A relationship between client and lawyer',
        text: 'When you consult or engage a lawyer through Kala Network, the engagement, the professional fees and the conduct of the work are between you and that lawyer. Kala Court provides the workspace in which the record is kept. It does not supervise cases, guarantee conduct or adjudicate disputes between clients and lawyers, though records kept on the platform are available to both sides.',
      },
    ],
  },
  {
    id: 'verification',
    title: '4. What verification means',
    blocks: [
      {
        heading: 'Credentials reviewed, not outcomes promised',
        text: 'Verification on Kala Court means that a lawyer\u2019s bar council or bar association enrolment details and professional credentials were reviewed against the requirements of the relevant jurisdiction. It is a review of credentials, not a rating of skill and not a guarantee of any case outcome. You remain responsible for choosing the lawyer you engage.',
      },
    ],
  },
  {
    id: 'accounts',
    title: '5. Accounts and acceptable use',
    blocks: [
      {
        heading: 'Your responsibilities',
        text: 'Register with accurate details, keep your credentials secure and use the two factor authentication option if you enable it. Do not use the platform to upload unlawful content, to impersonate anyone, to probe or disrupt the service, or to misrepresent credentials. Lawyers must not misstate their enrolment, specialisations or fees. We may suspend accounts that break these rules, and we record the relevant audit trail when we do.',
      },
    ],
  },
  {
    id: 'billing',
    title: '6. Subscriptions and billing',
    blocks: [
      {
        heading: 'Stated prices, stated limits, honest status',
        text: 'Plan prices and limits are published on the pricing page and enforced in the product. Online payment is being connected: until it is live, subscriptions are recorded as awaiting payment and no charge is made. Lawyer professional fees are always separate from platform subscriptions and are agreed directly between client and lawyer. When payment goes live, recurring billing terms will be shown at checkout before any charge.',
      },
    ],
  },
  {
    id: 'liability',
    title: '7. Liability',
    blocks: [
      {
        heading: 'Limits to the extent permitted by law',
        text: 'The platform is provided with care, including hashed evidence storage, participant-only access and audit logging, but no software is infallible and nothing in the service is promised as unbreakable. To the extent permitted by applicable law, Kala Court Technologies is not liable for lost profits, missed deadlines arising from user error or omission, or the outcome of legal matters. Nothing in these terms limits liability that cannot be limited by law.',
      },
    ],
  },
  {
    id: 'law',
    title: '8. Governing law',
    blocks: [
      {
        heading: 'Pakistan',
        text: 'These terms are governed by the laws of Pakistan, and the courts of Islamabad have jurisdiction over disputes arising from them. Where platform features are used in other jurisdictions during expansion, applicable local law is addressed in country-specific supplements as they are published.',
      },
    ],
  },
  {
    id: 'changes',
    title: '9. Changes to these terms',
    blocks: [
      {
        heading: 'Announced, not silent',
        text: 'These terms may be updated as the service evolves. Material changes are announced in the product before they take effect, and the platform keeps the current text always available on this page. Continuing to use the service after a change takes effect constitutes acceptance of the updated terms.',
      },
    ],
  },
]

export default function TermsPage() {
  return (
    <>
      <PublicPageHero
        eyebrow="Terms and conditions"
        title="The agreement, written to be read."
        description="These terms state what Kala Court is and is not, what verification means, how billing works today and what the platform does not promise. Short sections, plain language."
      />

      <article className="kc-container pb-16 md:pb-24">
        <div className="mx-auto max-w-3xl">
          <div className="rounded-2xl bg-dark-canvas border border-dark-border p-6 md:p-8">
            <p className="text-[14px] leading-relaxed text-white/70">
              The short version: Kala Court is software for legal work, not a
              law firm and not legal advice. Lawyers you engage act for you, not
              for us. Verification reviews credentials, not outcomes. Prices and
              limits are published and enforced, and while payment integration
              is pending nothing is charged.
            </p>
          </div>

          <nav aria-label="Terms contents" className="kc-panel mt-8 p-6">
            <p className="eyebrow">Contents</p>
            <ul className="mt-3 space-y-2">
              {SECTIONS.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="text-[14px] text-ink-secondary kc-transition hover:text-gold"
                  >
                    {section.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {SECTIONS.map((section) => (
            <section key={section.id} id={section.id} className="mt-12 scroll-mt-24">
              <h2 className="font-display text-[26px] leading-tight text-ink md:text-[30px]">
                {section.title}
              </h2>
              {section.blocks.map((block) => (
                <div key={block.heading} className="mt-5">
                  <h3 className="text-[16px] font-semibold text-ink">{block.heading}</h3>
                  <p className="mt-2 max-w-[68ch] text-[14.5px] leading-[1.75] text-ink-secondary">
                    {block.text}
                  </p>
                </div>
              ))}
            </section>
          ))}

          <div className="mt-12 rounded-2xl bg-surface border border-hairline p-6 md:p-8">
            <p className="text-[14px] leading-relaxed text-ink-secondary">
              Related documents: the{' '}
              <Link href="/privacy" className="font-medium text-gold hover:text-gold-hover kc-transition">
                privacy policy
              </Link>{' '}
              and the{' '}
              <Link href="/security" className="font-medium text-gold hover:text-gold-hover kc-transition">
                security model
              </Link>{' '}
              form part of the platform's published commitments.
            </p>
          </div>
        </div>
      </article>

      <CtaBand
        eyebrow="Questions"
        title="If a clause is unclear, ask about it."
        text="The team explains these terms through the contact page without charging for the explanation."
        primary={{ href: '/contact', label: 'Contact the team' }}
        secondary={{ href: '/faq', label: 'Read the FAQ' }}
      />
    </>
  )
}
