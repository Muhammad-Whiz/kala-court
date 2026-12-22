'use client'

import * as React from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Loader2, AlertCircle, CheckCircle2, MailX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { apiPost, ApiError } from '@/lib/api-client'

export function VerifyEmailClient() {
  const searchParams = useSearchParams()
  const token = searchParams.get('token')

  const [state, setState] = React.useState<'verifying' | 'success' | 'error' | 'missing'>(
    token ? 'verifying' : 'missing'
  )
  const [message, setMessage] = React.useState<string | null>(null)
  const [email, setEmail] = React.useState<string | null>(null)

  React.useEffect(() => {
    let cancelled = false
    if (!token) {
      setState('missing')
      return
    }
    setState('verifying')
    apiPost<{ verified: boolean; email: string }>('/api/auth/verify-email', { token })
      .then((data) => {
        if (cancelled) return
        setState('success')
        setEmail(data.email ?? null)
      })
      .catch((err) => {
        if (cancelled) return
        setState('error')
        setMessage(
          err instanceof ApiError
            ? err.message
            : 'The verification could not be completed. Try again.'
        )
      })
    return () => {
      cancelled = true
    }
  }, [token])

  if (state === 'verifying') {
    return (
      <div className="kc-card p-8 text-center">
        <Loader2
          className="mx-auto h-8 w-8 animate-spin text-gold"
          aria-hidden="true"
        />
        <h2 className="mt-5 font-display text-2xl text-ink">Verifying your email</h2>
        <p className="mt-2 text-[14px] text-ink-secondary">
          Checking the link against our verification records. This takes a
          moment.
        </p>
        <span className="sr-only" role="status">
          Verifying email
        </span>
      </div>
    )
  }

  if (state === 'success') {
    return (
      <div className="kc-card p-8">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-verified-tint">
          <CheckCircle2 className="h-5 w-5 text-verified" aria-hidden="true" />
        </div>
        <h2 className="mt-5 font-display text-2xl text-ink">Email verified.</h2>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-secondary">
          {email ? (
            <>
              The address <span className="font-medium text-ink">{email}</span> is
              now confirmed. Sign in and open your workspace.
            </>
          ) : (
            'Your address is now confirmed. Sign in and open your workspace.'
          )}
        </p>
        <Button asChild className="mt-6 w-full rounded-full">
          <Link href="/dashboard">Open Kala OS</Link>
        </Button>
      </div>
    )
  }

  if (state === 'missing') {
    return (
      <div className="kc-card p-8">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-pending-tint">
          <MailX className="h-5 w-5 text-pending" aria-hidden="true" />
        </div>
        <h2 className="mt-5 font-display text-2xl text-ink">No verification token</h2>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-secondary">
          This page confirms the email link you received when registering. The
          link looks incomplete, so there is nothing to verify here. Sign in and
          check your account settings, or request a fresh link.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Button asChild variant="outline" className="flex-1 rounded-full">
            <Link href="/login">Sign in</Link>
          </Button>
          <Button asChild variant="outline" className="flex-1 rounded-full">
            <Link href="/contact">Contact the team</Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="kc-card p-8">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-crimson-tint">
        <AlertCircle className="h-5 w-5 text-crimson" aria-hidden="true" />
      </div>
      <h2 className="mt-5 font-display text-2xl text-ink">Link not valid</h2>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-secondary">
        {message ?? 'The verification link is not valid.'} Verification links
        are single use and expire after 24 hours. If yours has expired, sign in
        and request a new one, or write to the team through the contact page.
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Button asChild className="flex-1 rounded-full">
          <Link href="/login">Sign in</Link>
        </Button>
        <Button asChild variant="outline" className="flex-1 rounded-full">
          <Link href="/contact">Contact the team</Link>
        </Button>
      </div>
    </div>
  )
}
