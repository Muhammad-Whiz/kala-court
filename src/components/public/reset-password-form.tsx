'use client'

import * as React from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Loader2, AlertCircle, Eye, EyeOff, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { apiPost, ApiError } from '@/lib/api-client'

export function ResetPasswordForm() {
  const searchParams = useSearchParams()
  const token = searchParams.get('token')

  const [password, setPassword] = React.useState('')
  const [confirm, setConfirm] = React.useState('')
  const [showPassword, setShowPassword] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [done, setDone] = React.useState(false)

  const hasLength = password.length >= 10
  const hasLetter = /[a-zA-Z]/.test(password)
  const hasNumber = /[0-9]/.test(password)
  const passwordValid = hasLength && hasLetter && hasNumber

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    if (password !== confirm) {
      setError('The two passwords do not match.')
      return
    }
    if (!token) {
      setError('This link is missing its token.')
      return
    }
    setLoading(true)
    try {
      await apiPost('/api/auth/password/reset', { token, password })
      setDone(true)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'The reset failed. Try again in a moment.')
    } finally {
      setLoading(false)
    }
  }

  if (done) {
    return (
      <div className="kc-card p-8">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-verified-tint">
          <CheckCircle2 className="h-5 w-5 text-verified" aria-hidden="true" />
        </div>
        <h2 className="mt-5 font-display text-2xl text-ink">Password updated.</h2>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-secondary">
          Your password has been changed and every previous session on every
          device has been signed out.
        </p>
        <Button asChild className="mt-6 w-full rounded-full">
          <Link href="/login">Sign in with the new password</Link>
        </Button>
      </div>
    )
  }

  if (!token) {
    return (
      <div className="kc-card p-8">
        <h2 className="font-display text-2xl text-ink">Reset link incomplete</h2>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-secondary">
          This page needs a valid reset token in its link. Request a new reset
          link and open it from there.
        </p>
        <Button asChild variant="outline" className="mt-6 w-full rounded-full">
          <Link href="/forgot-password">Request a new reset link</Link>
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="kc-card p-6 md:p-8" noValidate>
      <h2 className="font-display text-2xl text-ink">Set a new password</h2>
      <p className="mt-2 text-[14px] text-ink-secondary">
        Choose a strong password. Reset links can be used once and expire after
        one hour.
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
        <Label htmlFor="reset-password">New password</Label>
        <div className="relative">
          <Input
            id="reset-password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            autoComplete="new-password"
            placeholder="At least 10 characters"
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
        <ul className="mt-1.5 space-y-1">
          <li className={`flex items-center gap-1.5 text-[12px] ${hasLength ? 'text-verified' : 'text-ink-tertiary'}`}>
            <CheckCircle2 className={`h-3 w-3 ${hasLength ? '' : 'opacity-40'}`} />
            At least 10 characters
          </li>
          <li className={`flex items-center gap-1.5 text-[12px] ${hasLetter ? 'text-verified' : 'text-ink-tertiary'}`}>
            <CheckCircle2 className={`h-3 w-3 ${hasLetter ? '' : 'opacity-40'}`} />
            Contains a letter
          </li>
          <li className={`flex items-center gap-1.5 text-[12px] ${hasNumber ? 'text-verified' : 'text-ink-tertiary'}`}>
            <CheckCircle2 className={`h-3 w-3 ${hasNumber ? '' : 'opacity-40'}`} />
            Contains a number
          </li>
        </ul>
      </div>

      <div className="mt-5 space-y-2">
        <Label htmlFor="reset-confirm">Confirm new password</Label>
        <Input
          id="reset-confirm"
          type={showPassword ? 'text' : 'password'}
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          required
          autoComplete="new-password"
          placeholder="Repeat the new password"
        />
      </div>

      <Button type="submit" className="mt-6 w-full rounded-full" disabled={loading || !passwordValid}>
        {loading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            Updating
          </>
        ) : (
          'Update password'
        )}
      </Button>
    </form>
  )
}
