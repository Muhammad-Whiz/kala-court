'use client'

import * as React from 'react'
import { Link2, RotateCcw } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { StatusBadge } from '@/components/kala/status-badge'
import { useToast } from '@/hooks/use-toast'
import { apiGet, apiPatch, apiPost, formatDateTime, ApiError } from '@/lib/api-client'
import { CopyButton } from './copy-value'
import {
  shareUrl,
  shareStatusTone,
  type ShareLinkItem,
} from './vault-shared'

const EXPIRY_OPTIONS = [
  { hours: '1', label: '1 hour' },
  { hours: '24', label: '1 day' },
  { hours: '72', label: '3 days' },
  { hours: '168', label: '7 days' },
  { hours: '720', label: '30 days' },
]

// Share link creator plus the owner's link list for one document or one
// evidence item. Anyone with the link URL can open the public metadata view
// and download while the budget lasts, so copy carefully.

export function ShareLinksPanel({
  documentId,
  evidenceId,
  title,
}: {
  documentId?: string
  evidenceId?: string
  title: string
}) {
  const { toast } = useToast()
  const [links, setLinks] = React.useState<ShareLinkItem[] | null>(null)
  const [expiresInHours, setExpiresInHours] = React.useState('24')
  const [maxViews, setMaxViews] = React.useState('5')
  const [creating, setCreating] = React.useState(false)
  const [revokingId, setRevokingId] = React.useState<string | null>(null)

  const targetKey = documentId ?? evidenceId ?? ''

  const loadLinks = React.useCallback(async () => {
    try {
      const data = await apiGet<{ links: ShareLinkItem[] }>('/api/share')
      setLinks(
        data.links.filter((link) =>
          documentId ? link.documentId === documentId : link.evidenceId === evidenceId
        )
      )
    } catch {
      setLinks([])
    }
  }, [documentId, evidenceId])

  React.useEffect(() => {
    if (!targetKey) return
    void loadLinks()
  }, [targetKey, loadLinks])

  async function createLink() {
    const views = Number.parseInt(maxViews, 10)
    setCreating(true)
    try {
      await apiPost<{ link: ShareLinkItem }>('/api/share', {
        ...(documentId ? { documentId } : { evidenceId }),
        expiresInHours: Number.parseInt(expiresInHours, 10),
        maxViews: Number.isNaN(views) ? 5 : views,
      })
      toast({
        title: 'Share link created',
        description: 'Copy the link below. Anyone who has it can open the file while it stays valid.',
      })
      await loadLinks()
    } catch (err) {
      toast({
        title: 'Could not create the link',
        description: err instanceof ApiError ? err.message : 'Try again in a moment.',
        variant: 'destructive',
      })
    } finally {
      setCreating(false)
    }
  }

  async function revoke(link: ShareLinkItem) {
    setRevokingId(link.id)
    try {
      await apiPatch(`/api/share/${link.id}`, { revoke: true })
      toast({ title: 'Link revoked', description: 'The public URL stops working immediately.' })
      await loadLinks()
    } catch (err) {
      toast({
        title: 'Could not revoke the link',
        description: err instanceof ApiError ? err.message : 'Try again in a moment.',
        variant: 'destructive',
      })
    } finally {
      setRevokingId(null)
    }
  }

  const activeLinks = (links ?? []).filter((link) => link.status === 'ACTIVE')
  const pastLinks = (links ?? []).filter((link) => link.status !== 'ACTIVE')

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-hairline bg-surface p-4">
        <div className="flex items-center gap-2">
          <Link2 className="h-4 w-4 text-gold" aria-hidden="true" />
          <p className="text-sm font-medium text-ink">New share link for {title}</p>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
          No account is needed to open the link. Opening the link once uses one view; downloads
          stop when the view budget runs out.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={`share-expiry-${targetKey}`}>Expires after</Label>
            <Select value={expiresInHours} onValueChange={setExpiresInHours}>
              <SelectTrigger id={`share-expiry-${targetKey}`} aria-label="Link expiry">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {EXPIRY_OPTIONS.map((option) => (
                  <SelectItem key={option.hours} value={option.hours}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`share-views-${targetKey}`}>Max views (1 to 100)</Label>
            <Input
              id={`share-views-${targetKey}`}
              type="number"
              min={1}
              max={100}
              value={maxViews}
              onChange={(e) => setMaxViews(e.target.value)}
            />
          </div>
        </div>
        <Button
          type="button"
          onClick={createLink}
          disabled={creating}
          className="mt-3 w-full rounded-full sm:w-auto"
        >
          {creating ? 'Creating' : 'Create link'}
        </Button>
      </div>

      <div className="space-y-2">
        <p className="eyebrow">Active links</p>
        {links === null ? (
          <p className="text-xs text-ink-tertiary">Loading links...</p>
        ) : activeLinks.length === 0 ? (
          <p className="text-xs text-ink-tertiary">
            No active links. Create one above to share this item outside Kala Court.
          </p>
        ) : (
          <ul className="space-y-2">
            {activeLinks.map((link) => (
              <li key={link.id} className="rounded-xl border border-hairline bg-elevated p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${shareStatusTone(link.status)}`}>
                    {link.status.toLowerCase()}
                  </span>
                  <span className="tnum text-xs text-ink-tertiary">
                    {link.viewCount}/{link.maxViews} views used, expires {formatDateTime(link.expiresAt)}
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <code className="min-w-0 flex-1 truncate rounded-lg border border-hairline bg-surface px-2.5 py-1.5 font-mono text-[11px] text-ink">
                    {shareUrl(link.token)}
                  </code>
                  <CopyButton value={shareUrl(link.token)} label="Copy share link" />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    onClick={() => revoke(link)}
                    disabled={revokingId === link.id}
                  >
                    <RotateCcw className="mr-1 h-3 w-3" aria-hidden="true" />
                    Revoke
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {pastLinks.length > 0 ? (
        <div className="space-y-2">
          <p className="eyebrow">Expired, revoked or used up</p>
          <ul className="space-y-1.5">
            {pastLinks.map((link) => (
              <li
                key={link.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-hairline bg-canvas px-3 py-2"
              >
                <StatusBadge status={link.status} />
                <span className="tnum text-[11px] text-ink-tertiary">
                  {link.viewCount}/{link.maxViews} views, expired {formatDateTime(link.expiresAt)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
