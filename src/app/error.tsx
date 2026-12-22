'use client'

import Link from 'next/link'
import { Wordmark } from '@/components/kala/wordmark'
import { Button } from '@/components/ui/button'
import { RefreshCw, ArrowLeft, AlertTriangle } from 'lucide-react'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="flex min-h-screen flex-col bg-dark-canvas text-white">
      <div className="kc-container flex flex-1 flex-col items-center justify-center py-24 text-center">
        <Wordmark tone="light" href="/" size="md" />
        <div className="mt-16 rounded-3xl border border-white/10 bg-white/5 px-8 py-14 md:px-16">
          <AlertTriangle className="mx-auto h-8 w-8 text-gold-bright" aria-hidden="true" />
          <p className="eyebrow mt-6 text-gold-bright">Something failed</p>
          <h1 className="kc-hero-heading mt-3 text-white">
            This page could not be rendered.
          </h1>
          <p className="mx-auto mt-6 max-w-[56ch] text-[15px] leading-relaxed text-white/60">
            An unexpected error interrupted this page. It is not necessarily a
            problem with your account or your data, and your workspace records
            are unaffected. The error has been logged on our side with a
            reference, so it can be investigated.
          </p>
          {error.digest ? (
            <p className="mt-4 text-xs text-white/40 tnum">
              Error reference: {error.digest}
            </p>
          ) : null}
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="rounded-full px-7">
              <button type="button" onClick={reset}>
                <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
                Try again
              </button>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="rounded-full border-white/25 px-7 text-white hover:bg-white/10"
            >
              <Link href="/">
                <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
                Back to the homepage
              </Link>
            </Button>
          </div>
          <p className="mx-auto mt-8 max-w-[48ch] text-[13px] leading-relaxed text-white/40">
            If the same error keeps appearing, report it through the contact
            page with the subject Support and include the reference above.
          </p>
        </div>
        <p className="mt-10 text-xs text-white/35 tnum">
          Kala Court Technologies, Islamabad
        </p>
      </div>
    </div>
  )
}
