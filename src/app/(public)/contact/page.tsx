import type { Metadata } from 'next'
import { Landmark, Inbox, Clock } from 'lucide-react'
import { PublicPageHero } from '@/components/public/public-page-hero'
import { ContactForm } from '@/components/public/contact-form'

export const metadata: Metadata = {
  title: 'Contact',
  description:
    'Contact the Kala Court platform team for general questions, sales, lawyer onboarding, institutions, security reports and support.',
}

const SUBJECT_GUIDE = [
  { label: 'General', text: 'Questions about what the platform is or how something works.' },
  { label: 'Sales', text: 'Plan selection, invoicing arrangements and volume discussions.' },
  { label: 'Lawyer onboarding', text: 'Verification questions and getting your practice onto the network.' },
  { label: 'Institution', text: 'Institutional enrollment inquiries, handled under the separation rules.' },
  { label: 'Security', text: 'Responsible disclosure of a security issue. Do not include credentials.' },
  { label: 'Support', text: 'Account access, billing status and problems inside the workspace.' },
]

export default function ContactPage() {
  return (
    <>
      <PublicPageHero
        eyebrow="Contact"
        title="Every message lands in the team inbox."
        description="There is no call centre and no ticket queue theatre. Messages arrive in the platform team inbox in Islamabad and are answered in order, within two working days on working days."
      />

      <section className="kc-container pb-16 md:pb-24">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:gap-10">
          <ContactForm />

          <div className="space-y-4">
            {/* Office card, map-free */}
            <div className="kc-card p-6 md:p-8">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-tint">
                <Landmark className="h-5 w-5 text-gold" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-display text-xl text-ink">Where the team works</h2>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-secondary">
                Islamabad, Pakistan. The platform is built here first, and the
                verification and platform teams operate from this office.
              </p>
              <p className="mt-4 text-[13px] leading-relaxed text-ink-tertiary">
                No public phone line is published while the team is small: the
                form keeps every request on the record and answered in order,
                which is the entire point of the platform. Use the form;
                messages land in the platform team inbox.
              </p>
              <div className="mt-5 flex items-center gap-2 rounded-xl bg-surface border border-hairline px-4 py-3">
                <Clock className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                <p className="text-[13px] text-ink-secondary">
                  Replies within two working days on working days.
                </p>
              </div>
            </div>

            {/* Subject guide */}
            <div className="kc-card p-6 md:p-8">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-tint">
                <Inbox className="h-5 w-5 text-gold" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-display text-xl text-ink">Choosing a subject</h2>
              <ul className="mt-4 space-y-3">
                {SUBJECT_GUIDE.map((item) => (
                  <li key={item.label} className="border-b border-hairline pb-3 last:border-0 last:pb-0">
                    <p className="text-[13.5px] font-semibold text-ink">{item.label}</p>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-ink-secondary">
                      {item.text}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
