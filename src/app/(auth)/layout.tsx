import { Wordmark } from '@/components/kala/wordmark'
import { ShieldCheck, Lock, Landmark } from 'lucide-react'

const TRUST_POINTS = [
  {
    icon: ShieldCheck,
    title: 'Bar-verified network',
    text: 'Lawyers are listed only after their enrolment credentials are reviewed.',
  },
  {
    icon: Lock,
    title: 'Encrypted session security',
    text: 'HttpOnly sessions, revocable devices and optional two factor authentication.',
  },
  {
    icon: Landmark,
    title: 'Pakistan first market',
    text: 'Pakistani courts, bar credentials and rupee pricing, configured natively.',
  },
]

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-canvas">
      {/* Brand panel */}
      <aside className="hidden w-[42%] flex-col justify-between bg-dark-canvas p-10 text-white lg:flex xl:p-14">
        <Wordmark tone="light" href="/" size="md" />
        <div>
          <p className="font-display text-[34px] leading-tight xl:text-[40px]">
            Justice, with clarity.
          </p>
          <p className="mt-4 max-w-[42ch] text-[15px] leading-relaxed text-white/55">
            One secure account for your matters, documents, deadlines and legal
            research. Technology for legal work, not a law firm.
          </p>
          <ul className="mt-10 space-y-5">
            {TRUST_POINTS.map((point) => (
              <li key={point.title} className="flex items-start gap-3.5">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5">
                  <point.icon className="h-3.5 w-3.5 text-gold-bright" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[14px] font-medium text-white">{point.title}</p>
                  <p className="mt-0.5 max-w-[40ch] text-[13px] leading-relaxed text-white/50">
                    {point.text}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-white/35 tnum">Kala Court Technologies, Islamabad</p>
      </aside>

      {/* Form panel */}
      <div className="flex min-h-screen w-full flex-1 items-center justify-center bg-canvas px-5 py-14 sm:px-8">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  )
}
