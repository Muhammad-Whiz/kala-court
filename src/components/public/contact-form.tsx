'use client'

import * as React from 'react'
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { apiPost, ApiError } from '@/lib/api-client'

const SUBJECTS = ['General', 'Sales', 'Lawyer onboarding', 'Institution', 'Security', 'Support'] as const

export function ContactForm() {
  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [subject, setSubject] = React.useState<string>('General')
  const [message, setMessage] = React.useState('')
  const [website, setWebsite] = React.useState('')
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [sent, setSent] = React.useState(false)

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await apiPost('/api/contact', {
        name: name.trim(),
        email: email.trim(),
        subject,
        message: message.trim(),
        website,
      })
      setSent(true)
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'The message could not be sent. Try again in a moment.'
      )
    } finally {
      setLoading(false)
    }
  }

  if (sent) {
    return (
      <div className="kc-card p-8">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-verified-tint">
          <CheckCircle2 className="h-5 w-5 text-verified" aria-hidden="true" />
        </div>
        <h3 className="mt-5 font-display text-2xl text-ink">Message received.</h3>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-secondary">
          The team replies within two working days on working days. Messages land
          in the platform team inbox and are read in the order they arrive.
        </p>
        <p className="mt-4 text-[13px] text-ink-tertiary">
          Email confirmations are not sent yet, so there is nothing to check in
          your inbox after this.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="kc-card p-6 md:p-8" noValidate>
      {error ? (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-crimson/25 bg-crimson-tint px-4 py-3"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-crimson" aria-hidden="true" />
          <p className="text-[13px] leading-relaxed text-crimson">{error}</p>
        </div>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="contact-name">Full name</Label>
          <Input
            id="contact-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            minLength={2}
            maxLength={80}
            autoComplete="name"
            placeholder="Your name"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="contact-email">Email</Label>
          <Input
            id="contact-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            autoComplete="email"
            placeholder="you@example.com"
          />
        </div>
      </div>

      <div className="mt-5 space-y-2">
        <Label htmlFor="contact-subject">Subject</Label>
        <Select value={subject} onValueChange={(value) => setSubject(value)}>
          <SelectTrigger id="contact-subject" className="w-full">
            <SelectValue placeholder="Choose a subject" />
          </SelectTrigger>
          <SelectContent>
            {SUBJECTS.map((item) => (
              <SelectItem key={item} value={item}>
                {item}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="mt-5 space-y-2">
        <Label htmlFor="contact-message">Message</Label>
        <Textarea
          id="contact-message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          required
          minLength={10}
          maxLength={2000}
          rows={6}
          placeholder="Tell us what you need. For security reports, describe the issue without credentials."
          className="resize-y min-h-[140px]"
        />
        <p className="text-right text-xs text-ink-tertiary tnum">{message.length}/2000</p>
      </div>

      {/* Honeypot: hidden from users and assistive tech, filled only by bots. */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="contact-website">Website</label>
        <input
          id="contact-website"
          name="website"
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <div className="mt-6 flex items-center justify-between gap-4">
        <p className="text-xs leading-relaxed text-ink-tertiary">
          Replies come within two working days on working days.
        </p>
        <Button type="submit" className="rounded-full px-7" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              Sending
            </>
          ) : (
            'Send message'
          )}
        </Button>
      </div>
    </form>
  )
}
