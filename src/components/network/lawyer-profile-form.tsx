'use client'

import * as React from 'react'
import Link from 'next/link'
import { Loader2, Plus, Trash2, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { StatusBadge } from '@/components/kala/status-badge'
import { VerifiedBadge } from './verified-badge'
import { useToast } from '@/hooks/use-toast'
import { apiGet, apiPatch, apiPost, formatDate, ApiError } from '@/lib/api-client'
import { COUNTRIES, LANGUAGES } from '@/lib/constants'
import { PRACTICE_AREAS, FEE_STRUCTURES, CREDENTIAL_TYPES, WEEK_DAYS } from './practice-areas'

export interface LawyerProfileInitial {
  name: string
  phone: string
  city: string
  country: string
  headline: string
  bio: string
  specializations: string[]
  languages: string[]
  education: string
  website: string
  consultationFee: number
  hourlyRate: number
  currency: string
  feeStructure: string
  acceptConsultations: boolean
  acceptingClients: boolean
  availability: Record<string, [string, string][]>
}

interface CredentialRow {
  type: string
  authority: string
  number: string
  issuedDate: string
  expiresAt: string
}

interface VerificationState {
  verificationStatus: string
  verificationNotes: string | null
  barCouncil: string
  barNumber: string
  licenseJurisdiction: string
  requests: {
    id: string
    status: string
    submittedAt: string
    reviewedAt: string | null
    notes: string | null
  }[]
  credentials: {
    id: string
    type: string
    authority: string
    number: string | null
    issuedDate: string | null
    expiresAt: string | null
    verificationStatus: string
  }[]
}

interface DayState {
  enabled: boolean
  start: string
  end: string
}

const EMPTY_DAY: DayState = { enabled: false, start: '09:00', end: '17:00' }

function daysToState(availability: Record<string, [string, string][]>): Record<string, DayState> {
  const state: Record<string, DayState> = {}
  for (const day of WEEK_DAYS) {
    const slot = availability[day.key]?.[0]
    state[day.key] = slot
      ? { enabled: true, start: slot[0].slice(0, 5), end: slot[1].slice(0, 5) }
      : { ...EMPTY_DAY }
  }
  return state
}

// Professional profile editor for lawyers, plus the verification card that
// drives POST /api/verification. All saves are explicit; nothing autosaves.
export function LawyerProfileForm({ initial }: { initial: LawyerProfileInitial }) {
  const { toast } = useToast()
  const [values, setValues] = React.useState<LawyerProfileInitial>(initial)
  const [days, setDays] = React.useState<Record<string, DayState>>(() =>
    daysToState(initial.availability ?? {})
  )
  const [saving, setSaving] = React.useState(false)
  const [profileError, setProfileError] = React.useState<string | null>(null)

  // Verification state
  const [verification, setVerification] = React.useState<VerificationState | null>(null)
  const [verificationLoading, setVerificationLoading] = React.useState(true)
  const [barCouncil, setBarCouncil] = React.useState('')
  const [barNumber, setBarNumber] = React.useState('')
  const [jurisdiction, setJurisdiction] = React.useState('')
  const [credentialRows, setCredentialRows] = React.useState<CredentialRow[]>([])
  const [submittingVerification, setSubmittingVerification] = React.useState(false)
  const [verificationError, setVerificationError] = React.useState<string | null>(null)

  const loadVerification = React.useCallback(async () => {
    try {
      const data = await apiGet<VerificationState>('/api/verification')
      setVerification(data)
      setBarCouncil(data.barCouncil ?? '')
      setBarNumber(data.barNumber ?? '')
      setJurisdiction(data.licenseJurisdiction ?? '')
    } catch {
      // No verification data yet: keep the card editable and honest.
      setVerification(null)
    } finally {
      setVerificationLoading(false)
    }
  }, [])

  React.useEffect(() => {
    loadVerification()
  }, [loadVerification])

  function set<K extends keyof LawyerProfileInitial>(key: K, value: LawyerProfileInitial[K]) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  function toggleIn(key: 'specializations' | 'languages', value: string) {
    setValues((prev) => {
      const list = prev[key]
      return {
        ...prev,
        [key]: list.includes(value) ? list.filter((item) => item !== value) : [...list, value],
      }
    })
  }

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault()
    setProfileError(null)

    if (values.headline.length > 160) {
      setProfileError('Headline must be 160 characters or fewer.')
      return
    }
    if (values.consultationFee < 0 || values.hourlyRate < 0) {
      setProfileError('Fees cannot be negative.')
      return
    }

    const availability: Record<string, [string, string][]> = {}
    for (const day of WEEK_DAYS) {
      const entry = days[day.key]
      if (entry?.enabled && entry.start && entry.end) {
        availability[day.key] = [[entry.start, entry.end]]
      }
    }

    setSaving(true)
    try {
      const updated = await apiPatch<{ slug: string }>('/api/profile', {
        name: values.name.trim(),
        phone: values.phone.trim() || undefined,
        city: values.city.trim() || undefined,
        country: values.country,
        headline: values.headline.trim() || undefined,
        bio: values.bio.trim() || undefined,
        specializations: values.specializations,
        languages: values.languages,
        education: values.education.trim() || undefined,
        website: values.website.trim() || undefined,
        consultationFee: values.consultationFee,
        hourlyRate: values.hourlyRate,
        feeStructure: values.feeStructure,
        acceptConsultations: values.acceptConsultations,
        acceptingClients: values.acceptingClients,
        availability,
      })
      toast({
        title: 'Professional profile saved',
        description: 'Your public profile reflects these details immediately.',
        action: (
          <Button asChild variant="outline" size="sm" className="rounded-full">
            <Link href={`/lawyers/${updated.slug}`}>View public profile</Link>
          </Button>
        ),
      })
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Could not save your profile. Please try again.'
      setProfileError(message)
      toast({
        title: 'Save failed',
        description: message,
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  async function submitVerification() {
    setVerificationError(null)
    if (barCouncil.trim().length < 2) {
      setVerificationError('Bar council is required.')
      return
    }
    if (!barNumber.trim()) {
      setVerificationError('Bar number is required.')
      return
    }
    const credentials = credentialRows
      .filter((row) => row.authority.trim().length >= 2)
      .map((row) => ({
        type: row.type,
        authority: row.authority.trim(),
        number: row.number.trim() || undefined,
        issuedDate: row.issuedDate || undefined,
        expiresAt: row.expiresAt || undefined,
      }))

    setSubmittingVerification(true)
    try {
      const result = await apiPost<{ note: string; verificationStatus: string }>('/api/verification', {
        barCouncil: barCouncil.trim(),
        barNumber: barNumber.trim(),
        jurisdiction: jurisdiction.trim() || undefined,
        credentials,
      })
      toast({
        title: 'Verification submitted',
        description: result.note,
      })
      setCredentialRows([])
      await loadVerification()
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Could not submit for verification.'
      setVerificationError(message)
    } finally {
      setSubmittingVerification(false)
    }
  }

  const latestRequest = verification?.requests?.[0] ?? null

  return (
    <div className="flex flex-col gap-6">
      {/* Profile editor */}
      <form onSubmit={saveProfile} className="kc-card flex flex-col gap-6 p-5 md:p-6" noValidate>
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl text-ink">Professional profile</h2>
          <p className="text-sm text-ink-secondary">
            These details appear on your public profile once verification is approved. Your slug and
            email never change here.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="lawyer-name">Full name</Label>
            <Input
              id="lawyer-name"
              value={values.name}
              onChange={(event) => set('name', event.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="lawyer-phone">Phone</Label>
            <Input
              id="lawyer-phone"
              value={values.phone}
              onChange={(event) => set('phone', event.target.value)}
              placeholder="+92 300 0000000"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="lawyer-city">City</Label>
            <Input
              id="lawyer-city"
              value={values.city}
              onChange={(event) => set('city', event.target.value)}
              placeholder="Karachi"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="lawyer-country">Country</Label>
            <Select value={values.country || undefined} onValueChange={(value) => set('country', value)}>
              <SelectTrigger id="lawyer-country" aria-label="Country">
                <SelectValue placeholder="Select a country" />
              </SelectTrigger>
              <SelectContent>
                {COUNTRIES.map((country) => (
                  <SelectItem key={country} value={country}>
                    {country}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="lawyer-headline">Headline</Label>
          <Input
            id="lawyer-headline"
            value={values.headline}
            onChange={(event) => set('headline', event.target.value)}
            placeholder="High court advocate focused on commercial disputes"
            maxLength={160}
          />
          <p className="text-xs text-ink-tertiary">Shown under your name in the directory. Max 160 characters.</p>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="lawyer-bio">Professional bio</Label>
          <Textarea
            id="lawyer-bio"
            value={values.bio}
            onChange={(event) => set('bio', event.target.value)}
            rows={6}
            maxLength={4000}
            placeholder="Your background, courts of practice, notable work and how you help clients."
          />
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium text-ink">Specializations</legend>
            <div className="flex flex-wrap gap-2">
              {PRACTICE_AREAS.map((area) => {
                const active = values.specializations.includes(area.key)
                return (
                  <button
                    key={area.key}
                    type="button"
                    onClick={() => toggleIn('specializations', area.key)}
                    aria-pressed={active}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium kc-transition ${
                      active
                        ? 'border-gold bg-gold-tint text-gold-hover'
                        : 'border-hairline text-ink-secondary hover:border-hairline-strong'
                    }`}
                  >
                    {area.label}
                  </button>
                )
              })}
            </div>
            <p className="text-xs text-ink-tertiary">Pick the areas you actively practice in.</p>
          </fieldset>

          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium text-ink">Languages</legend>
            <div className="flex flex-wrap gap-2">
              {LANGUAGES.map((language) => {
                const active = values.languages.includes(language)
                return (
                  <button
                    key={language}
                    type="button"
                    onClick={() => toggleIn('languages', language)}
                    aria-pressed={active}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium kc-transition ${
                      active
                        ? 'border-gold bg-gold-tint text-gold-hover'
                        : 'border-hairline text-ink-secondary hover:border-hairline-strong'
                    }`}
                  >
                    {language}
                  </button>
                )
              })}
            </div>
            <p className="text-xs text-ink-tertiary">Clients filter the directory by these.</p>
          </fieldset>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="lawyer-education">Education</Label>
            <Input
              id="lawyer-education"
              value={values.education}
              onChange={(event) => set('education', event.target.value)}
              placeholder="LLB, University of the Punjab"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="lawyer-website">Website</Label>
            <Input
              id="lawyer-website"
              value={values.website}
              onChange={(event) => set('website', event.target.value)}
              placeholder="https://"
            />
          </div>
        </div>

        <Separator />

        <div className="flex flex-col gap-4">
          <h3 className="font-display text-lg text-ink">Fees and availability</h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="lawyer-consultation-fee">Consultation fee ({values.currency})</Label>
              <Input
                id="lawyer-consultation-fee"
                type="number"
                min={0}
                step={1}
                value={values.consultationFee}
                onChange={(event) => set('consultationFee', Math.max(0, Number(event.target.value) || 0))}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="lawyer-hourly-rate">Hourly rate ({values.currency})</Label>
              <Input
                id="lawyer-hourly-rate"
                type="number"
                min={0}
                step={1}
                value={values.hourlyRate}
                onChange={(event) => set('hourlyRate', Math.max(0, Number(event.target.value) || 0))}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="lawyer-fee-structure">Fee structure</Label>
              <Select value={values.feeStructure} onValueChange={(value) => set('feeStructure', value)}>
                <SelectTrigger id="lawyer-fee-structure" aria-label="Fee structure">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FEE_STRUCTURES.map((structure) => (
                    <SelectItem key={structure.key} value={structure.key}>
                      {structure.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="kc-panel flex items-center justify-between gap-3 px-4 py-3">
              <span>
                <span className="block text-sm font-medium text-ink">Accept consultations</span>
                <span className="block text-xs text-ink-tertiary">
                  Clients can request consultations from your profile.
                </span>
              </span>
              <Switch
                checked={values.acceptConsultations}
                onCheckedChange={(checked) => set('acceptConsultations', checked)}
                aria-label="Accept consultations"
              />
            </label>
            <label className="kc-panel flex items-center justify-between gap-3 px-4 py-3">
              <span>
                <span className="block text-sm font-medium text-ink">Accepting new clients</span>
                <span className="block text-xs text-ink-tertiary">
                  Engagement proposals can be sent to you.
                </span>
              </span>
              <Switch
                checked={values.acceptingClients}
                onCheckedChange={(checked) => set('acceptingClients', checked)}
                aria-label="Accepting new clients"
              />
            </label>
          </div>

          <fieldset className="flex flex-col gap-3">
            <legend className="text-sm font-medium text-ink">Weekly availability</legend>
            <div className="flex flex-col gap-2">
              {WEEK_DAYS.map((day) => {
                const entry = days[day.key] ?? { ...EMPTY_DAY }
                return (
                  <div
                    key={day.key}
                    className="flex flex-wrap items-center gap-3 rounded-lg border border-hairline bg-elevated px-3.5 py-2.5"
                  >
                    <Switch
                      checked={entry.enabled}
                      onCheckedChange={(checked) =>
                        setDays((prev) => ({ ...prev, [day.key]: { ...entry, enabled: checked } }))
                      }
                      aria-label={`${day.label} available`}
                    />
                    <span className="w-20 text-sm text-ink">{day.label}</span>
                    {entry.enabled ? (
                      <div className="flex items-center gap-2">
                        <Input
                          type="time"
                          value={entry.start}
                          onChange={(event) =>
                            setDays((prev) => ({
                              ...prev,
                              [day.key]: { ...entry, start: event.target.value },
                            }))
                          }
                          className="h-8 w-28 tnum"
                          aria-label={`${day.label} start time`}
                        />
                        <span className="text-xs text-ink-tertiary">to</span>
                        <Input
                          type="time"
                          value={entry.end}
                          onChange={(event) =>
                            setDays((prev) => ({
                              ...prev,
                              [day.key]: { ...entry, end: event.target.value },
                            }))
                          }
                          className="h-8 w-28 tnum"
                          aria-label={`${day.label} end time`}
                        />
                      </div>
                    ) : (
                      <span className="text-xs text-ink-tertiary">Not available</span>
                    )}
                  </div>
                )
              })}
            </div>
            <p className="text-xs text-ink-tertiary">
              Saved as your weekly schedule. One slot per day keeps this simple; detailed slots come later.
            </p>
          </fieldset>
        </div>

        {profileError ? (
          <p className="rounded-lg border border-crimson/25 bg-crimson-tint px-3 py-2 text-xs font-medium text-crimson" role="alert">
            {profileError}
          </p>
        ) : null}

        <div>
          <Button type="submit" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Saving
              </>
            ) : (
              'Save profile'
            )}
          </Button>
        </div>
      </form>

      {/* Verification card */}
      <section className="kc-card flex flex-col gap-5 p-5 md:p-6" aria-labelledby="verification-heading">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="verification-heading" className="font-display text-xl text-ink">
              Verification
            </h2>
            {verificationLoading ? (
              <span className="text-xs text-ink-tertiary">Checking status</span>
            ) : verification ? (
              verification.verificationStatus === 'VERIFIED' ? (
                <VerifiedBadge label="Verified" />
              ) : (
                <StatusBadge status={verification.verificationStatus} />
              )
            ) : null}
          </div>
          <p className="text-sm text-ink-secondary">
            The platform team reviews bar council records manually. Until your profile is verified it
            stays out of the public directory, even if every other field is complete.
          </p>
        </div>

        {latestRequest ? (
          <div className="kc-panel flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div>
              <p className="text-sm font-medium text-ink">
                Latest request: <StatusBadge status={latestRequest.status} />
              </p>
              <p className="tnum mt-1 text-xs text-ink-tertiary">
                Submitted {formatDate(latestRequest.submittedAt)}
                {latestRequest.reviewedAt ? ` · reviewed ${formatDate(latestRequest.reviewedAt)}` : ''}
              </p>
            </div>
            {verification?.verificationNotes ? (
              <p className="max-w-[48ch] text-xs text-ink-secondary">
                Reviewer note: {verification.verificationNotes}
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="bar-council">Bar council</Label>
            <Input
              id="bar-council"
              value={barCouncil}
              onChange={(event) => setBarCouncil(event.target.value)}
              placeholder="Punjab Bar Council"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="bar-number">Bar number</Label>
            <Input
              id="bar-number"
              value={barNumber}
              onChange={(event) => setBarNumber(event.target.value)}
              placeholder="e.g. PB-12345"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="bar-jurisdiction">License jurisdiction</Label>
            <Input
              id="bar-jurisdiction"
              value={jurisdiction}
              onChange={(event) => setJurisdiction(event.target.value)}
              placeholder="Punjab"
            />
          </div>
        </div>

        {verification && verification.credentials.length > 0 ? (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-ink">Submitted credentials</p>
            <ul className="scroll-slim flex max-h-56 flex-col gap-2 overflow-y-auto pr-1">
              {verification.credentials.map((credential) => (
                <li key={credential.id} className="kc-panel flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
                  <div>
                    <p className="text-sm text-ink">
                      {CREDENTIAL_TYPES.find((t) => t.key === credential.type)?.label ?? credential.type}
                      <span className="text-ink-tertiary"> · {credential.authority}</span>
                    </p>
                    <p className="tnum text-xs text-ink-tertiary">
                      {credential.number ? `No. ${credential.number.slice(0, 2)}****${credential.number.slice(-3)}` : 'Number withheld'}
                      {credential.issuedDate ? ` · issued ${formatDate(credential.issuedDate)}` : ''}
                    </p>
                  </div>
                  <StatusBadge status={credential.verificationStatus} />
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="flex flex-col gap-3">
          <p className="text-sm font-medium text-ink">Add credentials for review</p>
          {credentialRows.map((row, index) => (
            <div key={index} className="kc-panel grid gap-3 p-3.5 md:grid-cols-5">
              <Select
                value={row.type}
                onValueChange={(value) =>
                  setCredentialRows((prev) =>
                    prev.map((item, i) => (i === index ? { ...item, type: value } : item))
                  )
                }
              >
                <SelectTrigger aria-label="Credential type">
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  {CREDENTIAL_TYPES.map((type) => (
                    <SelectItem key={type.key} value={type.key}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                value={row.authority}
                onChange={(event) =>
                  setCredentialRows((prev) =>
                    prev.map((item, i) => (i === index ? { ...item, authority: event.target.value } : item))
                  )
                }
                placeholder="Issuing authority"
                aria-label="Issuing authority"
              />
              <Input
                value={row.number}
                onChange={(event) =>
                  setCredentialRows((prev) =>
                    prev.map((item, i) => (i === index ? { ...item, number: event.target.value } : item))
                  )
                }
                placeholder="Credential number"
                aria-label="Credential number"
              />
              <Input
                type="date"
                value={row.issuedDate}
                onChange={(event) =>
                  setCredentialRows((prev) =>
                    prev.map((item, i) => (i === index ? { ...item, issuedDate: event.target.value } : item))
                  )
                }
                aria-label="Issued date"
              />
              <div className="flex items-center gap-2">
                <Input
                  type="date"
                  value={row.expiresAt}
                  onChange={(event) =>
                    setCredentialRows((prev) =>
                      prev.map((item, i) => (i === index ? { ...item, expiresAt: event.target.value } : item))
                    )
                  }
                  aria-label="Expiry date"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="shrink-0 border-crimson/30 text-crimson"
                  onClick={() => setCredentialRows((prev) => prev.filter((_, i) => i !== index))}
                  aria-label="Remove credential row"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            className="w-fit rounded-full"
            onClick={() =>
              setCredentialRows((prev) => [
                ...prev,
                { type: 'BAR_LICENSE', authority: '', number: '', issuedDate: '', expiresAt: '' },
              ])
            }
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add credential
          </Button>
        </div>

        {verificationError ? (
          <p className="rounded-lg border border-crimson/25 bg-crimson-tint px-3 py-2 text-xs font-medium text-crimson" role="alert">
            {verificationError}
          </p>
        ) : null}

        <div className="flex flex-col gap-2">
          <Button
            type="button"
            onClick={submitVerification}
            disabled={submittingVerification || verificationLoading}
            className="w-fit"
          >
            {submittingVerification ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Submitting
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Submit for verification
              </>
            )}
          </Button>
          <p className="max-w-[70ch] text-xs text-ink-tertiary">
            What happens next: the Kala Court platform team checks your bar council and credential
            details manually, usually within a few working days. Submitting sets your profile to
            pending and, if an open request already exists, the API refuses a duplicate instead of
            creating one. You keep full editing access while the review runs.
          </p>
        </div>
      </section>
    </div>
  )
}
