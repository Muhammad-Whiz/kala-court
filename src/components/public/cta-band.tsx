import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function CtaBand({
  eyebrow,
  title,
  text,
  primary,
  secondary,
}: {
  eyebrow: string
  title: string
  text?: string
  primary: { href: string; label: string }
  secondary?: { href: string; label: string }
}) {
  return (
    <section className="kc-container pb-24">
      <div className="kc-dark-panel overflow-hidden">
        <div className="flex flex-col gap-8 p-8 md:flex-row md:items-center md:justify-between md:p-12">
          <div className="max-w-2xl">
            <p className="eyebrow text-gold-bright">{eyebrow}</p>
            <h2 className="mt-2 font-display text-[28px] leading-tight text-white md:text-[34px]">
              {title}
            </h2>
            {text ? (
              <p className="mt-3 max-w-[54ch] text-[15px] leading-relaxed text-white/60">
                {text}
              </p>
            ) : null}
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <Button asChild size="lg" className="rounded-full px-7">
              <Link href={primary.href}>
                {primary.label}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            {secondary ? (
              <Button
                asChild
                size="lg"
                variant="outline"
                className="rounded-full border-white/25 px-7 text-white hover:bg-white/10"
              >
                <Link href={secondary.href}>{secondary.label}</Link>
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  )
}
