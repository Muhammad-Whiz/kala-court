import Link from 'next/link'
import { Wordmark } from '@/components/kala/wordmark'
import { Button } from '@/components/ui/button'
import { ArrowLeft, ScrollText } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-dark-canvas text-white">
      <div className="kc-container flex flex-1 flex-col items-center justify-center py-24 text-center">
        <Wordmark tone="light" href="/" size="md" />
        <div className="mt-16 rounded-3xl border border-white/10 bg-white/5 px-8 py-14 md:px-16">
          <ScrollText className="mx-auto h-8 w-8 text-gold-bright" aria-hidden="true" />
          <p className="eyebrow mt-6 text-gold-bright">Page not found</p>
          <h1 className="kc-hero-heading mt-3 text-white">
            This page is not on the record.
          </h1>
          <p className="mx-auto mt-6 max-w-[52ch] text-[15px] leading-relaxed text-white/60">
            The address you followed does not match anything on the platform.
            It may have been moved, renamed, or typed incorrectly. Nothing has
            been lost: the record you are looking for lives in your workspace.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="rounded-full px-7">
              <Link href="/">
                <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
                Back to the homepage
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="rounded-full border-white/25 px-7 text-white hover:bg-white/10"
            >
              <Link href="/dashboard">Open Kala OS</Link>
            </Button>
          </div>
        </div>
        <p className="mt-10 text-xs text-white/35 tnum">
          Kala Court Technologies, Islamabad
        </p>
      </div>
    </div>
  )
}
