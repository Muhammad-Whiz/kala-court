'use client'

import * as React from 'react'
import Link from 'next/link'
import { Loader2, AlertCircle, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { apiPost, ApiError } from '@/lib/api-client'

export function ForgotPasswordForm() {
  const [email, setEmail] = React.useState('')
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [sent, setSent] = React.useState(false)
  const [devResetUrl, setDevResetUrl] = React.useState<string | null>(null)

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const data = await apiPost<{ delivered: boolean; resetUrlDevOnly?: string }>(
        '/api/auth/password/forgot',
        { email: email.trim() }
      )
      setSent(true)
      if (data.resetUrlDevOnly) setDevResetUrl(data.resetUrlDevOnly)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'The request failed. Try again in a moment.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="kc-card p-6 md:p-8">
      <h2 className="font-display text-2xl text-ink">Forgot password</h2>
      <p className="mt-2 text-[14px] leading-relaxed text-ink-secondary">
        Enter your account email. If the address exists, a reset link has been
        issued with a one hour validity.
      </p>

      {sent ? (
        <div className="mt-6 space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-verified/25 bg-verified-tint px-4 py-3">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-verified" aria-hidden="true" />
            <p className="text-[13px] leading-relaxed text-verified">
              If the address exists, a reset link has been issued.
            </p>
          </div>
          <p className="text-[13px] leading-relaxed text-ink-secondary">
            Honest note: email delivery is not connected on this deployment, so the
            message will not arrive in your inbox. Support can complete resets
            manually through the{' '}
            <Link href="/contact" className="font-medium text-gold hover:text-gold-hover kc-transition">
              contact page
            </Link>
            .
          </p>
          {devResetUrl ? (
            <p className="text-[13px] text-ink-tertiary">
              Development note: the reset link is{' '}
              <a href={devResetUrl} className="font-medium text-gold underline underline-offset-2">
                available here
              </a>{' '}
              on this deployment.
            </p>
          ) : null}
          <Button asChild variant="outline" className="w-full rounded-full">
            <Link href="/login">Back to sign in</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-crimson/25 bg-crimson-tint px-4 py-3"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-crimson" aria-hidden="true" />
              <p className="text-[13px] leading-relaxed text-crimson">{error}</p>
            </div>
          ) : null}
          <div className="space-y-2">
            <Label htmlFor="forgot-email">Email</Label>
            <Input
              id="forgot-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="email"
              placeholder="you@example.com"
              autoFocus
            />
          </div>
          <Button type="submit" className="w-full rounded-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                Sending
              </>
            ) : (
              'Send reset link'
            )}
          </Button>
          <p className="text-center text-[13px] text-ink-secondary">
            Remembered it?{' '}
            <Link href="/login" className="font-medium text-gold hover:text-gold-hover kc-transition">
              Sign in
            </Link>
          </p>
        </form>
      )}
    </div>
  )
}
