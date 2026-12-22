import type { Metadata } from 'next'
import Link from 'next/link'
import { PublicPageHero } from '@/components/public/public-page-hero'
import { CtaBand } from '@/components/public/cta-band'

export const metadata: Metadata = {
  title: 'Privacy policy',
  description:
    'What Kala Court collects, why, how it is stored and protected, how AI processing works, and your rights over your data.',
}

const SECTIONS = [
  {
    id: 'collection',
    title: '1. What we collect',
    blocks: [
      {
        heading: 'Account data',
        text: 'When you register, we collect your name, email address and a hash of your password (the password itself is never stored in readable form). We also record your role on the platform, your country and, if you choose to provide it, your city. Lawyers additionally provide bar council, enrolment number and specialisation details, which are used for verification review.',
      },
      {
        heading: 'Matter content you upload',
        text: 'Documents, photographs, video, audio and other files that you upload to Kala Vault, along with the text you write in matters, tasks and messages. This content belongs to you and is used only to provide the service to you and the participants you add to a matter.',
      },
      {
        heading: 'Usage metering and audit records',
        text: 'We meter plan-limited activity, such as Kala Intelligence queries and storage used, to enforce the limits of your plan. We also keep audit records of authentication events, matter changes and evidence access with actor, time and origin, because a record of who did what is part of the service you are paying for.',
      },
    ],
  },
  {
    id: 'why',
    title: '2. Why we collect it',
    blocks: [
      {
        heading: 'To provide the service',
        text: 'Account data authenticates you and routes platform communication. Matter content is stored so that you, and the matter participants you choose, can work on the case. Metering enforces plan limits. Audit logging protects the integrity of the record. None of this data is sold, rented or shared for advertising, and there is no advertising on the platform.',
      },
    ],
  },
  {
    id: 'security',
    title: '3. Storage and security summary',
    blocks: [
      {
        heading: 'How your data is protected',
        text: 'Traffic is encrypted in transit with TLS. Passwords are stored only as bcrypt hashes. Sessions use HttpOnly cookies and can be revoked per device. Matter access is checked server-side against participant membership on every request, and files in Kala Vault are hashed with SHA-256 so that any later change of bytes can be detected. The full detail, including what each control does and does not prove, is published on the security page.',
      },
    ],
  },
  {
    id: 'ai',
    title: '4. AI processing',
    blocks: [
      {
        heading: 'When your case content reaches an AI provider',
        text: 'Case content is sent to the configured AI provider only when you use Kala Intelligence, for example to answer a question, summarise a document or draft a notice. The AI adapter is provider-independent and its configuration and credentials live server-side. Content you upload or write is not sent to any third-party AI provider without your action. Intelligence responses are instructed to distinguish legal information from legal advice, to cite identifiable sources and to refuse to fabricate laws, cases, judgments or citations.',
      },
    ],
  },
  {
    id: 'retention',
    title: '5. Retention and deletion',
    blocks: [
      {
        heading: 'How long we keep things',
        text: 'Your matter content is retained while your account is active, because the record is the product. When you request account deletion, user content is erased through cascading database relations. Audit entries retain minimal actor fields for security integrity after account deletion, since removing them entirely would weaken the record that protects your matter history.',
      },
    ],
  },
  {
    id: 'rights',
    title: '6. Your rights',
    blocks: [
      {
        heading: 'Access, correction, portability and deletion',
        text: 'You can access and correct your account details in your workspace settings and export your own matter content. You can request deletion of your account and its content through the contact page, and we will confirm once it is complete. Email addresses are used for authentication and essential product notices only, and email delivery is not yet connected on this deployment, so no marketing email exists to unsubscribe from.',
      },
    ],
  },
  {
    id: 'contact',
    title: '7. Contact',
    blocks: [
      {
        heading: 'Questions about this policy',
        text: 'Write to the platform team through the contact page with the subject Privacy or Support. Kala Court operates from Islamabad, Pakistan. This policy describes current practice and is updated when practice changes; material changes are announced in the product.',
      },
    ],
  },
]

export default function PrivacyPage() {
  return (
    <>
      <PublicPageHero
        eyebrow="Privacy policy"
        title="What we collect, why, and what we never do."
        description="This policy describes Kala Court's current practice in plain language. It is specific on purpose: where something is not yet implemented, it says so."
      />

      <article className="kc-container pb-16 md:pb-24">
        <div className="mx-auto max-w-3xl">
          <nav aria-label="Policy contents" className="kc-panel p-6">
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
              Related reading: the{' '}
              <Link href="/security" className="font-medium text-gold hover:text-gold-hover kc-transition">
                security model
              </Link>{' '}
              and the{' '}
              <Link href="/terms" className="font-medium text-gold hover:text-gold-hover kc-transition">
                terms and conditions
              </Link>{' '}
              describe the technical controls and the legal basis of the
              service respectively.
            </p>
          </div>
        </div>
      </article>

      <CtaBand
        eyebrow="Privacy questions"
        title="Ask about your data before you trust us with it."
        text="The team answers privacy questions through the contact page with the same specificity this policy uses."
        primary={{ href: '/contact', label: 'Contact the team' }}
        secondary={{ href: '/security', label: 'Read the security model' }}
      />
    </>
  )
}
