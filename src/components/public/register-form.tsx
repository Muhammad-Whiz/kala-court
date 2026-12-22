'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Loader2, AlertCircle, Eye, EyeOff, CheckCircle2, Circle, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { apiPost, ApiError } from '@/lib/api-client'
import { COUNTRIES, PRACTICE_AREA_KEYS } from '@/lib/constants'

const BAR_COUNCILS = [
  'Punjab Bar Council',
  'Sindh Bar Council',
  'Khyber Pakhtunkhwa Bar Council',
  'Balochistan Bar Council',
  'Islamabad Bar Council',
  'Gilgit-Baltistan Bar Council',
  'Azad Jammu and Kashmir Bar Council',
] as const

const PRACTICE_AREA_NAMES: Record<string, string> = {
  civil: 'Civil litigation',
  criminal: 'Criminal defence',
  family: 'Family law',
  property: 'Property and land',
  corporate: 'Corporate and commercial',
  tax: 'Taxation',
  labor: 'Labour and employment',
  immigration: 'Immigration',
  intellectual_property: 'Intellectual property',
  constitutional: 'Constitutional and human rights',
  banking: 'Banking and finance',
  cyber: 'Cyber and data',
}

const PLAN_NAMES: Record<string, string> = {
  BRONZE: 'Bronze',
  PREMIUM: 'Premium',
  ELITE: 'Elite',
  LAWYER_PRO: 'Lawyer Professional',
  LAWYER_ELITE: 'Lawyer Elite',
}

type Role = 'CLIENT' | 'LAWYER'

export function RegisterForm() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const planKeyParam = searchParams.get('plan')
  const roleParam = searchParams.get('role')?.toUpperCase()
  const initialRole: Role =
    roleParam === 'LAWYER' || (planKeyParam && planKeyParam.startsWith('LAWYER'))
      ? 'LAWYER'
      : 'CLIENT'
  const planName = planKeyParam ? PLAN_NAMES[planKeyParam.toUpperCase()] : undefined

  const [role, setRole] = React.useState<Role>(initialRole)
  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [showPassword, setShowPassword] = React.useState(false)
  const [country, setCountry] = React.useState<string>('Pakistan')
  const [city, setCity] = React.useState('')
  const [barCouncil, setBarCouncil] = React.useState<string>('')
  const [barNumber, setBarNumber] = React.useState('')
  const [specializations, setSpecializations] = React.useState<string[]>([])
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [notice, setNotice] = React.useState(false)
  const [devVerifyUrl, setDevVerifyUrl] = React.useState<string | null>(null)

  const hasLength = password.length >= 10
  const hasLetter = /[a-zA-Z]/.test(password)
  const hasNumber = /[0-9]/.test(password)
  const passwordValid = hasLength && hasLetter && hasNumber

  function toggleSpecialization(key: string) {
    setSpecializations((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key]
    )
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const payload: Record<string, unknown> = {
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        country,
      }
      if (city.trim()) payload.city = city.trim()
      if (role === 'LAWYER') {
        if (barCouncil) payload.barCouncil = barCouncil
        if (barNumber.trim()) payload.barNumber = barNumber.trim()
        if (specializations.length > 0) payload.specializations = specializations.join(', ')
      }
      const data = await apiPost<{ userId: string; verifyUrl?: string }>(
        '/api/auth/register',
        payload
      )
      if (data.verifyUrl) setDevVerifyUrl(data.verifyUrl)
      setNotice(true)
      window.setTimeout(() => {
        router.push('/dashboard')
        router.refresh()
      }, 1200)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Registration failed. Try again in a moment.')
    } finally {
      setLoading(false)
    }
  }

  if (notice) {
    return (
      <div className="kc-card p-8">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-verified-tint">
          <CheckCircle2 className="h-5 w-5 text-verified" aria-hidden="true" />
        </div>
        <h2 className="mt-5 font-display text-2xl text-ink">Account created.</h2>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-secondary">
          A verification email is queued. Email delivery is not connected on this
          deployment, so the message will not arrive yet. Your account works and
          you are being taken to your workspace.
        </p>
        {devVerifyUrl ? (
          <p className="mt-4 text-[13px] text-ink-tertiary">
            Development note: the verification link is{' '}
            <a href={devVerifyUrl} className="font-medium text-gold underline underline-offset-2">
              available here
            </a>{' '}
            on this deployment.
          </p>
        ) : null}
        <div className="mt-6 flex items-center gap-2 text-[13px] text-ink-tertiary">
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          Opening your workspace.
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="kc-card p-6 md:p-8" noValidate>
      <h2 className="font-display text-2xl text-ink">Create your account</h2>
      <p className="mt-2 text-[14px] text-ink-secondary">
        One workspace for matters, documents and legal research.
      </p>
      {planName ? (
        <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-gold-tint px-3 py-1 text-[12px] font-medium text-gold">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Selected plan: {planName}. You can review plans after sign in.
        </p>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-xl border border-crimson/25 bg-crimson-tint px-4 py-3"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-crimson" aria-hidden="true" />
          <p className="text-[13px] leading-relaxed text-crimson">{error}</p>
        </div>
      ) : null}

      {/* Role toggle */}
      <div className="mt-6 grid grid-cols-2 gap-3" role="radiogroup" aria-label="Account type">
        <button
          type="button"
          role="radio"
          aria-checked={role === 'CLIENT'}
          onClick={() => setRole('CLIENT')}
          className={`rounded-xl border px-4 py-3.5 text-left kc-transition ${
            role === 'CLIENT'
              ? 'border-gold bg-gold-tint'
              : 'border-hairline bg-elevated hover:border-hairline-strong'
          }`}
        >
          <span className="block text-[14px] font-semibold text-ink">Individual or business</span>
          <span className="mt-0.5 block text-[12px] text-ink-secondary">Manage your legal life</span>
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={role === 'LAWYER'}
          onClick={() => setRole('LAWYER')}
          className={`rounded-xl border px-4 py-3.5 text-left kc-transition ${
            role === 'LAWYER'
              ? 'border-gold bg-gold-tint'
              : 'border-hairline bg-elevated hover:border-hairline-strong'
          }`}
        >
          <span className="block text-[14px] font-semibold text-ink">Lawyer</span>
          <span className="mt-0.5 block text-[12px] text-ink-secondary">Run your practice</span>
        </button>
      </div>

      <div className="mt-5 space-y-2">
        <Label htmlFor="register-name">Full name</Label>
        <Input
          id="register-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          minLength={2}
          maxLength={80}
          autoComplete="name"
          placeholder={role === 'LAWYER' ? 'Advocate full name' : 'Your name'}
        />
      </div>

      <div className="mt-5 space-y-2">
        <Label htmlFor="register-email">Email</Label>
        <Input
          id="register-email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          autoComplete="email"
          placeholder="you@example.com"
        />
      </div>

      <div className="mt-5 space-y-2">
        <Label htmlFor="register-password">Password</Label>
        <div className="relative">
          <Input
            id="register-password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            autoComplete="new-password"
            placeholder="At least 10 characters"
            className="pr-11"
            aria-describedby="register-password-hint"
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
        <ul id="register-password-hint" className="mt-1.5 space-y-1">
          <li className={`flex items-center gap-1.5 text-[12px] ${hasLength ? 'text-verified' : 'text-ink-tertiary'}`}>
            {hasLength ? <CheckCircle2 className="h-3 w-3" /> : <Circle className="h-3 w-3" />}
            At least 10 characters
          </li>
          <li className={`flex items-center gap-1.5 text-[12px] ${hasLetter ? 'text-verified' : 'text-ink-tertiary'}`}>
            {hasLetter ? <CheckCircle2 className="h-3 w-3" /> : <Circle className="h-3 w-3" />}
            Contains a letter
          </li>
          <li className={`flex items-center gap-1.5 text-[12px] ${hasNumber ? 'text-verified' : 'text-ink-tertiary'}`}>
            {hasNumber ? <CheckCircle2 className="h-3 w-3" /> : <Circle className="h-3 w-3" />}
            Contains a number
          </li>
        </ul>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="register-country">Country</Label>
          <Select value={country} onValueChange={(value) => setCountry(value)}>
            <SelectTrigger id="register-country" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {COUNTRIES.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="register-city">City (optional)</Label>
          <Input
            id="register-city"
            value={city}
            onChange={(event) => setCity(event.target.value)}
            maxLength={60}
            autoComplete="address-level2"
            placeholder="e.g. Lahore"
          />
        </div>
      </div>

      {role === 'LAWYER' ? (
        <div className="mt-6 space-y-5 rounded-xl border border-hairline bg-surface p-5">
          <p className="text-[13px] leading-relaxed text-ink-secondary">
            Bar details start verification. Your profile appears in the network
            only after our team reviews your enrolment credentials.
          </p>
          <div className="space-y-2">
            <Label htmlFor="register-bar-council">Bar council</Label>
            <Select value={barCouncil} onValueChange={(value) => setBarCouncil(value)}>
              <SelectTrigger id="register-bar-council" className="w-full">
                <SelectValue placeholder="Select your bar council" />
              </SelectTrigger>
              <SelectContent>
                {BAR_COUNCILS.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="register-bar-number">Enrolment number</Label>
            <Input
              id="register-bar-number"
              value={barNumber}
              onChange={(event) => setBarNumber(event.target.value)}
              maxLength={60}
              placeholder="Your enrolment number"
            />
          </div>
          <div className="space-y-2">
            <Label>Specialisations</Label>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Practice area specialisations">
              {PRACTICE_AREA_KEYS.map((key) => {
                const selected = specializations.includes(key)
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleSpecialization(key)}
                    aria-pressed={selected}
                    className={`rounded-full border px-3 py-1.5 text-[12px] font-medium kc-transition ${
                      selected
                        ? 'border-gold bg-gold-tint text-gold'
                        : 'border-hairline bg-elevated text-ink-secondary hover:border-hairline-strong hover:text-ink'
                    }`}
                  >
                    {PRACTICE_AREA_NAMES[key] ?? key}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      ) : null}

      <Button type="submit" className="mt-6 w-full rounded-full" disabled={loading}>
        {loading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            Creating account
          </>
        ) : role === 'LAWYER' ? (
          'Create lawyer account'
        ) : (
          'Create account'
        )}
      </Button>

      <p className="mt-6 text-center text-[13px] text-ink-secondary">
        Already have an account?{' '}
        <Link href="/login" className="font-medium text-gold hover:text-gold-hover kc-transition">
          Sign in
        </Link>
      </p>
    </form>
  )
}
