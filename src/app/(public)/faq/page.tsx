import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { PublicPageHero } from '@/components/public/public-page-hero'
import { CtaBand } from '@/components/public/cta-band'

export const metadata: Metadata = {
  title: 'FAQ',
  description:
    'Frequently asked questions about Kala Court: what it is, legal advice, lawyer verification, document access, jurisdictions, subscriptions and security.',
}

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

export default function FaqPage() {
  return (
    <>
      <PublicPageHero
        eyebrow="Questions"
        title="Frequently asked, answered straight."
        description="The eight questions that come up most often, answered the way the platform answers everything: plainly, and without promising more than is true."
      />

      <section className="kc-container pb-16 md:pb-24">
        <div className="mx-auto max-w-3xl">
          <Accordion type="single" collapsible className="kc-card px-6 md:px-8 py-2">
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

          <div className="mt-10 rounded-2xl bg-surface border border-hairline p-6 md:p-8 text-center">
            <p className="text-[15px] font-medium text-ink">Something the FAQ does not cover?</p>
            <p className="mx-auto mt-2 max-w-[52ch] text-[14px] leading-relaxed text-ink-secondary">
              Write to the team through the contact page. Real questions from
              real users decide what gets added here.
            </p>
            <Link
              href="/contact"
              className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-gold hover:text-gold-hover kc-transition"
            >
              Ask us directly
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Get started"
        title="The fastest answer is the workspace itself."
        text="Create an account, open a matter and see how the platform behaves with your own documents in it."
        primary={{ href: '/register', label: 'Create your workspace' }}
        secondary={{ href: '/how-it-works', label: 'See how it works' }}
      />
    </>
  )
}
