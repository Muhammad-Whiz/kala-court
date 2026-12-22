'use client'

import * as React from 'react'
import { PageHeader } from '@/components/kala/page-header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { StatusBadge } from '@/components/kala/status-badge'
import { useToast } from '@/hooks/use-toast'
import {
  apiGet,
  apiPost,
  formatDateTime,
} from '@/lib/api-client'
import {
  ShieldCheck,
  KeyRound,
  MonitorSmartphone,
  Mail,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Fingerprint,
} from 'lucide-react'

interface SettingsUser {
  id: string
  name: string
  email: string
  role: string
  mfaEnabled: boolean
  emailVerified: boolean
}

interface SessionRow {
  id: string
  device: string | null
  userAgent: string | null
  ip: string | null
  createdAt: string
  expiresAt: string
  revoked: boolean
  current: boolean
}

function deviceLabel(s: SessionRow): string {
  if (s.device) return s.device
  const ua = s.userAgent ?? ''
  if (ua.includes('iPhone') || ua.includes('Android')) return 'Mobile browser'
  if (ua.includes('Macintosh')) return 'Mac browser'
  if (ua.includes('Windows')) return 'Windows browser'
  if (ua.includes('Linux')) return 'Linux browser'
  return 'Unknown device'
}

function truncateMiddle(value: string, head = 10, tail = 8): string {
  if (value.length <= head + tail) return value
  return `${value.slice(0, head)}...${value.slice(-tail)}`
}

export default function SettingsPanels({ user }: { user: SettingsUser }) {
  const { toast } = useToast()

  // ---- password ----
  const [currentPassword, setCurrentPassword] = React.useState('')
  const [newPassword, setNewPassword] = React.useState('')
  const [confirmPassword, setConfirmPassword] = React.useState('')
  const [changingPassword, setChangingPassword] = React.useState(false)

  // ---- MFA ----
  const [mfaEnabled, setMfaEnabled] = React.useState(user.mfaEnabled)
  const [mfaQr, setMfaQr] = React.useState<string | null>(null)
  const [mfaSecret, setMfaSecret] = React.useState<string | null>(null)
  const [mfaCode, setMfaCode] = React.useState('')
  const [mfaBusy, setMfaBusy] = React.useState(false)
  const [disablePassword, setDisablePassword] = React.useState('')

  // ---- sessions ----
  const [sessions, setSessions] = React.useState<SessionRow[]>([])
  const [sessionsLoading, setSessionsLoading] = React.useState(true)

  const loadSessions = React.useCallback(async () => {
    try {
      const data = await apiGet<{ sessions: SessionRow[] }>('/api/auth/sessions')
      setSessions(data.sessions)
    } catch {
      toast({ title: 'Could not load sessions', variant: 'destructive' })
    } finally {
      setSessionsLoading(false)
    }
  }, [toast])

  React.useEffect(() => {
    const timer = setTimeout(loadSessions, 0)
    return () => clearTimeout(timer)
  }, [loadSessions])

  async function changePassword() {
    if (newPassword.length < 10) {
      toast({ title: 'Password too short', description: 'Use at least 10 characters with a letter and a number.', variant: 'destructive' })
      return
    }
    if (newPassword !== confirmPassword) {
      toast({ title: 'Passwords do not match', variant: 'destructive' })
      return
    }
    setChangingPassword(true)
    try {
      await apiPost('/api/auth/password/change', { currentPassword, newPassword })
      toast({ title: 'Password changed', description: 'All other sessions were signed out for safety.' })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      loadSessions()
    } catch (error) {
      toast({
        title: 'Could not change password',
        description: error instanceof Error ? error.message : 'Try again',
        variant: 'destructive',
      })
    } finally {
      setChangingPassword(false)
    }
  }

  async function startMfa() {
    setMfaBusy(true)
    try {
      const data = await apiPost<{ qrDataUrl: string; secret: string }>('/api/auth/mfa/setup', {})
      setMfaQr(data.qrDataUrl)
      setMfaSecret(data.secret)
    } catch (error) {
      toast({
        title: 'Could not start setup',
        description: error instanceof Error ? error.message : 'Try again',
        variant: 'destructive',
      })
    } finally {
      setMfaBusy(false)
    }
  }

  async function confirmMfa() {
    if (!/^\d{6}$/.test(mfaCode)) {
      toast({ title: 'Enter the 6 digit code', variant: 'destructive' })
      return
    }
    setMfaBusy(true)
    try {
      await apiPost('/api/auth/mfa/setup', { code: mfaCode })
      // The enable step is a PUT on the same resource.
      const response = await fetch('/api/auth/mfa/setup', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: mfaCode }),
        credentials: 'same-origin',
      })
      const payload = await response.json()
      if (!response.ok || payload.error) {
        throw new Error(payload.error?.message ?? 'Verification failed')
      }
      setMfaEnabled(true)
      setMfaQr(null)
      setMfaSecret(null)
      setMfaCode('')
      toast({ title: 'Two factor authentication enabled' })
    } catch (error) {
      toast({
        title: 'Could not verify code',
        description: error instanceof Error ? error.message : 'Try the next code',
        variant: 'destructive',
      })
    } finally {
      setMfaBusy(false)
    }
  }

  async function disableMfa() {
    if (!disablePassword) {
      toast({ title: 'Enter your password to disable', variant: 'destructive' })
      return
    }
    setMfaBusy(true)
    try {
      await apiPost('/api/auth/mfa/disable', { password: disablePassword })
      setMfaEnabled(false)
      setDisablePassword('')
      toast({ title: 'Two factor authentication disabled' })
    } catch (error) {
      toast({
        title: 'Could not disable',
        description: error instanceof Error ? error.message : 'Try again',
        variant: 'destructive',
      })
    } finally {
      setMfaBusy(false)
    }
  }

  async function revokeSession(id: string) {
    try {
      await apiPost('/api/auth/sessions', { sessionId: id })
      toast({ title: 'Session revoked' })
      loadSessions()
    } catch {
      toast({ title: 'Could not revoke session', variant: 'destructive' })
    }
  }

  async function revokeAllOthers() {
    try {
      await apiPost('/api/auth/sessions', { revokeAllOthers: true })
      toast({ title: 'All other sessions signed out' })
      loadSessions()
    } catch {
      toast({ title: 'Could not sign out other sessions', variant: 'destructive' })
    }
  }

  async function resendVerification() {
    try {
      const data = await apiPost<{ delivered: boolean; verifyUrlDevOnly?: string }>('/api/auth/resend-verification')
      toast({
        title: 'Verification queued',
        description: data.delivered
          ? 'A new verification email was sent.'
          : 'Email delivery is not connected on this deployment yet. The platform team can complete verification.',
      })
    } catch (error) {
      toast({
        title: 'Could not resend',
        description: error instanceof Error ? error.message : 'Try again',
        variant: 'destructive',
      })
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Account"
        title="Settings and security"
        description="Password, two factor authentication, device sessions and account status."
      />

      {/* Account status */}
      <section className="kc-card mt-8 p-5">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-gold" />
          <h2 className="font-display text-lg text-ink">Account status</h2>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-surface p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-tertiary">Email</p>
            <p className="mt-1 truncate text-sm font-medium text-ink">{user.email}</p>
            {user.emailVerified ? (
              <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-verified">
                <CheckCircle2 className="h-3.5 w-3.5" /> Verified
              </span>
            ) : (
              <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-pending">
                <AlertTriangle className="h-3.5 w-3.5" /> Not verified
              </span>
            )}
          </div>
          <div className="rounded-xl bg-surface p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-tertiary">Role</p>
            <p className="mt-1 text-sm font-medium text-ink">{user.role.replaceAll('_', ' ').toLowerCase()}</p>
            <p className="mt-2 text-xs text-ink-secondary">Assigned by the platform</p>
          </div>
          <div className="rounded-xl bg-surface p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-tertiary">Two factor</p>
            <p className="mt-1 text-sm font-medium text-ink">{mfaEnabled ? 'Enabled' : 'Not enabled'}</p>
            <p className="mt-2 text-xs text-ink-secondary">{mfaEnabled ? 'Codes required at sign in' : 'Recommended for all accounts'}</p>
          </div>
        </div>
        {!user.emailVerified && (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-pending/30 bg-pending-tint p-4">
            <div className="text-sm text-ink-secondary">
              <span className="font-medium text-ink">Email verification pending.</span> Recovery
              and notices depend on it. Email delivery is not connected on this deployment yet.
            </div>
            <Button variant="outline" size="sm" onClick={resendVerification} className="shrink-0 rounded-full">
              <Mail className="mr-1.5 h-3.5 w-3.5" />
              Resend
            </Button>
          </div>
        )}
      </section>

      {/* Password */}
      <section className="kc-card mt-6 p-5">
        <div className="flex items-center gap-3">
          <KeyRound className="h-5 w-5 text-gold" />
          <h2 className="font-display text-lg text-ink">Password</h2>
        </div>
        <p className="mt-2 max-w-[62ch] text-sm text-ink-secondary">
          Changing your password signs out every other session immediately.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="current-password">Current password</Label>
            <Input
              id="current-password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new-password">New password</Label>
            <Input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              placeholder="10+ characters, letter and number"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirm-password">Confirm new password</Label>
            <Input
              id="confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
            />
          </div>
        </div>
        <div className="mt-4">
          <Button onClick={changePassword} disabled={changingPassword} className="rounded-full">
            {changingPassword ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Change password
          </Button>
        </div>
      </section>

      {/* MFA */}
      <section className="kc-card mt-6 p-5">
        <div className="flex items-center gap-3">
          <Fingerprint className="h-5 w-5 text-gold" />
          <h2 className="font-display text-lg text-ink">Two factor authentication</h2>
          <StatusBadge status={mfaEnabled ? 'VERIFIED' : 'PENDING'} className="ml-1" />
        </div>
        <p className="mt-2 max-w-[62ch] text-sm text-ink-secondary">
          Time based one time codes from any authenticator app (Google Authenticator,
          Authy, 1Password). Codes are checked at every sign in.
        </p>

        {!mfaEnabled && !mfaQr && (
          <div className="mt-4">
            <Button onClick={startMfa} disabled={mfaBusy} className="rounded-full">
              {mfaBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Set up authenticator
            </Button>
          </div>
        )}

        {mfaQr && (
          <div className="mt-5 grid gap-6 sm:grid-cols-[auto_1fr]">
            <div className="rounded-xl border border-hairline bg-elevated p-4 text-center">
              <img src={mfaQr} alt="Authenticator QR code" width={180} height={180} className="mx-auto" />
              <p className="mt-2 text-xs text-ink-tertiary">Scan with your authenticator app</p>
            </div>
            <div>
              <p className="text-sm font-medium text-ink">Manual setup</p>
              {mfaSecret && (
                <p className="mt-1 break-all rounded-lg bg-surface p-2 font-mono text-xs text-ink tnum">
                  {mfaSecret}
                </p>
              )}
              <div className="mt-4 space-y-1.5">
                <Label htmlFor="mfa-code">Enter the 6 digit code</Label>
                <Input
                  id="mfa-code"
                  inputMode="numeric"
                  maxLength={6}
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ''))}
                  className="tnum max-w-[160px] tracking-[0.4em]"
                  placeholder="000000"
                />
              </div>
              <div className="mt-3 flex gap-2">
                <Button onClick={confirmMfa} disabled={mfaBusy} className="rounded-full">
                  {mfaBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Confirm and enable
                </Button>
                <Button variant="outline" onClick={() => { setMfaQr(null); setMfaSecret(null); setMfaCode('') }} className="rounded-full">
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        )}

        {mfaEnabled && (
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="disable-password">Confirm password to disable</Label>
              <Input
                id="disable-password"
                type="password"
                value={disablePassword}
                onChange={(e) => setDisablePassword(e.target.value)}
                autoComplete="current-password"
                className="max-w-xs"
              />
            </div>
            <Button variant="outline" onClick={disableMfa} disabled={mfaBusy} className="rounded-full text-crimson">
              Disable two factor
            </Button>
          </div>
        )}
      </section>

      {/* Sessions */}
      <section className="kc-card mt-6 p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <MonitorSmartphone className="h-5 w-5 text-gold" />
            <h2 className="font-display text-lg text-ink">Device sessions</h2>
          </div>
          {sessions.filter((s) => !s.current && !s.revoked).length > 0 && (
            <Button variant="outline" size="sm" onClick={revokeAllOthers} className="rounded-full">
              Sign out all others
            </Button>
          )}
        </div>
        <p className="mt-2 max-w-[62ch] text-sm text-ink-secondary">
          Every signed in device is listed here. Revoking a session signs that device out instantly.
        </p>
        <Separator className="my-4" />
        {sessionsLoading ? (
          <div className="flex items-center gap-2 py-6 text-sm text-ink-secondary">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading sessions
          </div>
        ) : sessions.length === 0 ? (
          <p className="py-6 text-sm text-ink-secondary">No session records found.</p>
        ) : (
          <ul className="divide-y divide-hairline">
            {sessions.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-3.5">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-medium text-ink">
                    {deviceLabel(s)}
                    {s.current ? <Badge className="rounded-full bg-gold-tint text-gold-hover hover:bg-gold-tint">This device</Badge> : null}
                    {s.revoked ? <StatusBadge status="EXPIRED" /> : null}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-tertiary tnum">
                    Signed in {formatDateTime(s.createdAt)} · {s.ip ?? 'IP not recorded'} · ID {truncateMiddle(s.id)}
                  </p>
                </div>
                {!s.current && !s.revoked && (
                  <Button variant="ghost" size="sm" onClick={() => revokeSession(s.id)} className="shrink-0 text-crimson hover:text-crimson">
                    <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                    Revoke
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
