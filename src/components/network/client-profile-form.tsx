'use client'

import * as React from 'react'
import { Loader2 } from 'lucide-react'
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
import { useToast } from '@/hooks/use-toast'
import { apiPatch, ApiError } from '@/lib/api-client'
import { COUNTRIES } from '@/lib/constants'

export interface ClientProfileInitial {
  name: string
  phone: string
  city: string
  country: string
  nationality: string
  secondNationality: string
  address: string
  emergencyContactName: string
  emergencyContactPhone: string
}

// Client personal profile editor. PATCH /api/profile with the CLIENT shape.
export function ClientProfileForm({ initial }: { initial: ClientProfileInitial }) {
  const { toast } = useToast()
  const [values, setValues] = React.useState<ClientProfileInitial>(initial)
  const [saving, setSaving] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  function set<K extends keyof ClientProfileInitial>(key: K, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)

    if (values.name.trim().length < 2) {
      setError('Name must be at least 2 characters.')
      return
    }
    if (!values.country.trim()) {
      setError('Please select your country of residence.')
      return
    }

    setSaving(true)
    try {
      await apiPatch('/api/profile', {
        name: values.name.trim(),
        phone: values.phone.trim() || undefined,
        city: values.city.trim() || undefined,
        country: values.country,
        nationality: values.nationality.trim() || undefined,
        secondNationality: values.secondNationality.trim() || undefined,
        address: values.address.trim() || undefined,
        emergencyContactName: values.emergencyContactName.trim() || undefined,
        emergencyContactPhone: values.emergencyContactPhone.trim() || undefined,
      })
      toast({
        title: 'Profile saved',
        description: 'Your personal details were updated.',
      })
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Could not save your profile. Please try again.'
      setError(message)
      toast({
        title: 'Save failed',
        description: message,
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="client-name">Full name</Label>
          <Input
            id="client-name"
            value={values.name}
            onChange={(event) => set('name', event.target.value)}
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="client-phone">Phone</Label>
          <Input
            id="client-phone"
            value={values.phone}
            onChange={(event) => set('phone', event.target.value)}
            placeholder="+92 300 0000000"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="client-city">City</Label>
          <Input
            id="client-city"
            value={values.city}
            onChange={(event) => set('city', event.target.value)}
            placeholder="Lahore"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="client-country">Country of residence</Label>
          <Select value={values.country || undefined} onValueChange={(value) => set('country', value)}>
            <SelectTrigger id="client-country" aria-label="Country of residence">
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
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="client-nationality">Nationality</Label>
          <Input
            id="client-nationality"
            value={values.nationality}
            onChange={(event) => set('nationality', event.target.value)}
            placeholder="Pakistani"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="client-second-nationality">Second nationality, optional</Label>
          <Input
            id="client-second-nationality"
            value={values.secondNationality}
            onChange={(event) => set('secondNationality', event.target.value)}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="client-address">Address</Label>
        <Input
          id="client-address"
          value={values.address}
          onChange={(event) => set('address', event.target.value)}
          placeholder="House, street, area, city"
        />
        <p className="text-xs text-ink-tertiary">
          Shared with your lawyer only when a matter is opened.
        </p>
      </div>

      <fieldset className="kc-panel flex flex-col gap-4 p-4">
        <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-ink-tertiary">
          Emergency contact
        </legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="client-emergency-name">Contact name</Label>
            <Input
              id="client-emergency-name"
              value={values.emergencyContactName}
              onChange={(event) => set('emergencyContactName', event.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="client-emergency-phone">Contact phone</Label>
            <Input
              id="client-emergency-phone"
              value={values.emergencyContactPhone}
              onChange={(event) => set('emergencyContactPhone', event.target.value)}
            />
          </div>
        </div>
      </fieldset>

      {error ? (
        <p className="rounded-lg border border-crimson/25 bg-crimson-tint px-3 py-2 text-xs font-medium text-crimson" role="alert">
          {error}
        </p>
      ) : null}

      <div className="flex items-center gap-3">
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
        <p className="text-xs text-ink-tertiary">Your email address cannot be changed here.</p>
      </div>
    </form>
  )
}
