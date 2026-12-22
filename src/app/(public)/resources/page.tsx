import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Library, CircleHelp, ShieldCheck, Mail } from 'lucide-react'
import { PublicPageHero } from '@/components/public/public-page-hero'
import { CtaBand } from '@/components/public/cta-band'

export const metadata: Metadata = {
  title: 'Resources',
  description:
    'Kala Court resources: the public knowledge library, frequently asked questions, the published security model and the contact page.',
}

const RESOURCES = [
  {
    icon: Library,
    href: '/library',
    title: 'Knowledge library',
    text: 'Statutes, procedural guides, legal definitions and reference material for the Pakistani context, searchable and free to read. Entries are reviewed before publication and state their jurisdiction.',
    cta: 'Browse the library',
  },
  {
    icon: CircleHelp,
    href: '/faq',
    title: 'Frequently asked questions',
    text: 'The questions people ask before registering: what Kala Court is, whether it gives advice, how verification works, how subscriptions are handled.',
    cta: 'Read the FAQ',
  },
  {
    icon: ShieldCheck,
    href: '/security',
    title: 'Security model',
    text: 'The full published model: authentication, authorisation, data protection, AI boundaries and infrastructure, written to state what each control does and does not prove.',
    cta: 'Read the security model',
  },
  {
    icon: Mail,
    href: '/contact',
    title: 'Contact',
    text: 'General questions, sales, lawyer onboarding, institutions, security reports and support, all through one form that lands in the platform team inbox.',
    cta: 'Open the contact page',
  },
]

export default function ResourcesPage() {
  return (
    <>
      <PublicPageHero
        eyebrow="Resources"
        title="Read before you decide."
        description="Everything the platform publishes about itself is on the record: what the products do, how security works, what verification means and where the honest limits are. Start with any of these four."
      />

      <section className="kc-container pb-16 md:pb-24">
        <div className="grid gap-4 md:grid-cols-2">
          {RESOURCES.map((resource) => (
            <Link
              key={resource.href}
              href={resource.href}
              className="kc-card kc-lift group flex flex-col p-6 md:p-8"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-tint">
                <resource.icon className="h-5 w-5 text-gold" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-display text-[22px] leading-tight text-ink">
                {resource.title}
              </h2>
              <p className="mt-2.5 flex-1 text-[14px] leading-relaxed text-ink-secondary">
                {resource.text}
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-gold group-hover:text-gold-hover kc-transition">
                {resource.cta}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-10 kc-panel p-6 md:p-8">
          <h2 className="text-[15px] font-semibold text-ink">Legal documents</h2>
          <p className="mt-2 max-w-[68ch] text-[14px] leading-relaxed text-ink-secondary">
            The Privacy Policy and Terms and Conditions are written in plain
            language and describe what the platform collects, why, and what the
            service is and is not.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/privacy"
              className="inline-flex items-center gap-2 rounded-full border border-hairline bg-elevated px-4 py-2 text-[13px] font-medium text-ink-secondary kc-transition hover:border-gold hover:text-gold"
            >
              Privacy policy
            </Link>
            <Link
              href="/terms"
              className="inline-flex items-center gap-2 rounded-full border border-hairline bg-elevated px-4 py-2 text-[13px] font-medium text-ink-secondary kc-transition hover:border-gold hover:text-gold"
            >
              Terms and conditions
            </Link>
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Get started"
        title="The overview takes three minutes."
        text="If reading is done, the next step is short: create a workspace and look at a matter room from the inside."
        primary={{ href: '/register', label: 'Create your workspace' }}
        secondary={{ href: '/how-it-works', label: 'See how it works' }}
      />
    </>
  )
}
