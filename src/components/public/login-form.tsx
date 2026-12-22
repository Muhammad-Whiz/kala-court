'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Loader2, AlertCircle, Eye, EyeOff, KeyRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp'
import { apiPost, ApiError } from '@/lib/api-client'

export function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const next = searchParams.get('next') || '/dashboard'

  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [showPassword, setShowPassword] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const [mfaChallenge, setMfaChallenge] = React.useState<string | null>(null)
  const [code, setCode] = React.useState('')
  const [mfaLoading, setMfaLoading] = React.useState(false)

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const data = await apiPost<{
        mfaRequired: boolean
        challengeToken?: string
      }>('/api/auth/login', { email: email.trim(), password })
      if (data.mfaRequired && data.challengeToken) {
        setMfaChallenge(data.challengeToken)
      } else {
        router.push(next)
        router.refresh()
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sign in failed. Try again in a moment.')
    } finally {
      setLoading(false)
    }
  }

  async function handleMfaSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    setMfaLoading(true)
    try {
      await apiPost('/api/auth/mfa/verify-login', {
        challengeToken: mfaChallenge,
        code: code.replace(/\D/g, ''),
      })
      router.push(next)
      router.refresh()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Verification failed. Try again.')
    } finally {
      setMfaLoading(false)
    }
  }

  if (mfaChallenge) {
    return (
      <form onSubmit={handleMfaSubmit} className="kc-card p-6 md:p-8" noValidate>
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gold-tint">
          <KeyRound className="h-5 w-5 text-gold" aria-hidden="true" />
        </div>
        <h2 className="mt-5 font-display text-2xl text-ink">Two factor code</h2>
        <p className="mt-2 text-[14px] leading-relaxed text-ink-secondary">
          Enter the 6 digit code from your authenticator app. The code changes
          every 30 seconds.
        </p>

        {error ? (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-crimson/25 bg-crimson-tint px-4 py-3"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-crimson" aria-hidden="true" />
            <p className="text-[13px] leading-relaxed text-crimson">{error}</p>
          </div>
        ) : null}

        <div className="mt-6 flex justify-center">
          <InputOTP
            maxLength={6}
            value={code}
            onChange={(value) => setCode(value)}
            disabled={mfaLoading}
            autoFocus
          >
            <InputOTPGroup>
              <InputOTPSlot index={0} />
              <InputOTPSlot index={1} />
              <InputOTPSlot index={2} />
            </InputOTPGroup>
            <InputOTPGroup>
              <InputOTPSlot index={3} />
              <InputOTPSlot index={4} />
              <InputOTPSlot index={5} />
            </InputOTPGroup>
          </InputOTP>
        </div>

        <Button type="submit" className="mt-6 w-full rounded-full" disabled={mfaLoading || code.replace(/\D/g, '').length !== 6}>
          {mfaLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              Verifying
            </>
          ) : (
            'Verify and sign in'
          )}
        </Button>
        <button
          type="button"
          onClick={() => {
            setMfaChallenge(null)
            setCode('')
            setError(null)
          }}
          className="mt-4 w-full text-center text-[13px] font-medium text-ink-secondary kc-transition hover:text-gold"
        >
          Back to password sign in
        </button>
      </form>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="kc-card p-6 md:p-8" noValidate>
      <h2 className="font-display text-2xl text-ink">Sign in</h2>
      <p className="mt-2 text-[14px] text-ink-secondary">
        Open your workspace, matters and documents.
      </p>

      {error ? (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-xl border border-crimson/25 bg-crimson-tint px-4 py-3"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-crimson" aria-hidden="true" />
          <p className="text-[13px] leading-relaxed text-crimson">{error}</p>
        </div>
      ) : null}

      <div className="mt-6 space-y-2">
        <Label htmlFor="login-email">Email</Label>
        <Input
          id="login-email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          autoComplete="email"
          placeholder="you@example.com"
          autoFocus
        />
      </div>

      <div className="mt-5 space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="login-password">Password</Label>
          <Link
            href="/forgot-password"
            className="text-[13px] font-medium text-gold hover:text-gold-hover kc-transition"
          >
            Forgot password?
          </Link>
        </div>
        <div className="relative">
          <Input
            id="login-password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            autoComplete="current-password"
            placeholder="Your password"
            className="pr-11"
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-tertiary kc-transition hover:text-gold"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <Button type="submit" className="mt-6 w-full rounded-full" disabled={loading}>
        {loading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            Signing in
          </>
        ) : (
          'Sign in'
        )}
      </Button>

      <p className="mt-6 text-center text-[13px] text-ink-secondary">
        New to Kala Court?{' '}
        <Link href="/register" className="font-medium text-gold hover:text-gold-hover kc-transition">
          Create an account
        </Link>
      </p>
    </form>
  )
}
