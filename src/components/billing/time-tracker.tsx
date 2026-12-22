'use client'

import * as React from 'react'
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
import { useToast } from '@/hooks/use-toast'
import { apiGet, apiPost, formatMoney } from '@/lib/api-client'
import { Clock, Loader2, Plus, Trash2 } from 'lucide-react'

interface TimeRow {
  id: string
  matterId: string | null
  description: string
  minutes: number
  rate: number
  currency: string
  billable: string
  entryDate: string
  matter: { reference: string; title: string } | null
}

interface MyMatter {
  id: string
  reference: string
  title: string
}

export default function TimeTracker() {
  const { toast } = useToast()
  const [rows, setRows] = React.useState<TimeRow[]>([])
  const [matters, setMatters] = React.useState<MyMatter[]>([])
  const [loading, setLoading] = React.useState(true)
  const [busy, setBusy] = React.useState(false)
  const [showForm, setShowForm] = React.useState(false)

  const [matterId, setMatterId] = React.useState<string>('none')
  const [description, setDescription] = React.useState('')
  const [hours, setHours] = React.useState('1')
  const [minutes, setMinutes] = React.useState('0')
  const [rate, setRate] = React.useState('')
  const [billable, setBillable] = React.useState('BILLABLE')

  const load = React.useCallback(async () => {
    try {
      const [timeData, matterRes] = await Promise.all([
        apiGet<{ entries: TimeRow[] }>('/api/time'),
        fetch('/api/matters?pageSize=50&status=', { cache: 'no-store', credentials: 'same-origin' }).then((r) => r.json()),
      ])
      setRows(timeData.entries)
      const payload = matterRes?.data
      const list = payload?.matters ?? payload?.items ?? []
      setMatters(list.map((m: { id: string; reference: string; title: string }) => ({ id: m.id, reference: m.reference, title: m.title })))
    } catch {
      toast({ title: 'Could not load time entries', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }, [toast])

  React.useEffect(() => {
    const timer = setTimeout(load, 0)
    return () => clearTimeout(timer)
  }, [load])

  const totalMinutes = rows.reduce((sum, r) => sum + r.minutes, 0)
  const billableAmount = rows
    .filter((r) => r.billable === 'BILLABLE')
    .reduce((sum, r) => sum + (r.minutes / 60) * r.rate, 0)

  async function submit() {
    if (description.trim().length < 3) {
      toast({ title: 'Describe the work in a few words', variant: 'destructive' })
      return
    }
    const total = parseInt(hours || '0', 10) * 60 + parseInt(minutes || '0', 10)
    if (total < 1) {
      toast({ title: 'Enter the time spent', variant: 'destructive' })
      return
    }
    setBusy(true)
    try {
      await apiPost('/api/time', {
        matterId: matterId === 'none' ? null : matterId,
        description: description.trim(),
        minutes: total,
        rate: rate ? parseFloat(rate) : undefined,
        billable,
      })
      toast({ title: 'Time logged' })
      setDescription('')
      setHours('1')
      setMinutes('0')
      setShowForm(false)
      load()
    } catch (error) {
      toast({
        title: 'Could not log time',
        description: error instanceof Error ? error.message : 'Try again',
        variant: 'destructive',
      })
    } finally {
      setBusy(false)
    }
  }

  async function remove(id: string) {
    try {
      await apiPost('/api/time', {})
      await fetch('/api/time', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
        credentials: 'same-origin',
      })
      toast({ title: 'Entry removed' })
      load()
    } catch {
      toast({ title: 'Could not remove entry', variant: 'destructive' })
    }
  }

  function fmtDuration(mins: number): string {
    const h = Math.floor(mins / 60)
    const m = mins % 60
    return h > 0 ? `${h}h ${m}m` : `${m}m`
  }

  return (
    <section className="kc-card p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Clock className="h-5 w-5 text-gold" />
          <h2 className="font-display text-lg text-ink">Time tracking</h2>
        </div>
        {!showForm && (
          <Button size="sm" onClick={() => setShowForm(true)} className="rounded-full">
            <Plus className="mr-1.5 h-3.5 w-3.5" /> Log time
          </Button>
        )}
      </div>

      <div className="mt-3 flex gap-6 text-sm">
        <span className="text-ink-secondary">
          Total logged: <span className="font-medium text-ink tnum">{fmtDuration(totalMinutes)}</span>
        </span>
        <span className="text-ink-secondary">
          Billable value: <span className="font-medium text-ink tnum">{formatMoney(Math.round(billableAmount))}</span>
        </span>
      </div>

      {showForm && (
        <div className="mt-4 grid gap-3 rounded-xl bg-surface p-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="time-matter">Matter (optional)</Label>
            <Select value={matterId} onValueChange={setMatterId}>
              <SelectTrigger id="time-matter" className="bg-elevated">
                <SelectValue placeholder="No specific matter" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No specific matter</SelectItem>
                {matters.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.reference} · {m.title.slice(0, 40)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="time-description">Work description</Label>
            <Textarea
              id="time-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Drafted plaint, reviewed land record, hearing preparation..."
              rows={2}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="time-hours">Hours</Label>
            <Input id="time-hours" type="number" min="0" max="23" value={hours} onChange={(e) => setHours(e.target.value)} className="tnum bg-elevated" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="time-minutes">Minutes</Label>
            <Input id="time-minutes" type="number" min="0" max="59" value={minutes} onChange={(e) => setMinutes(e.target.value)} className="tnum bg-elevated" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="time-rate">Rate per hour (blank uses profile rate)</Label>
            <Input id="time-rate" type="number" min="0" value={rate} onChange={(e) => setRate(e.target.value)} className="tnum bg-elevated" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="time-billable">Category</Label>
            <Select value={billable} onValueChange={setBillable}>
              <SelectTrigger id="time-billable" className="bg-elevated">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="BILLABLE">Billable</SelectItem>
                <SelectItem value="NON_BILLABLE">Non billable</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2 sm:col-span-2">
            <Button onClick={submit} disabled={busy} className="rounded-full">
              {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Save entry
            </Button>
            <Button variant="outline" onClick={() => setShowForm(false)} className="rounded-full">
              Cancel
            </Button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-5 text-sm text-ink-secondary">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading entries
        </div>
      ) : rows.length === 0 ? (
        <p className="py-5 text-sm text-ink-secondary">
          No time logged yet. Track work here and bill it from your invoices.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-hairline">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">{r.description}</p>
                <p className="text-xs text-ink-tertiary tnum">
                  {r.matter ? `${r.matter.reference} · ` : ''}
                  {fmtDuration(r.minutes)} · {formatMoney(r.rate, r.currency)}/hour ·{' '}
                  {r.billable === 'BILLABLE' ? 'billable' : 'non billable'}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="text-sm font-medium text-ink tnum">
                  {formatMoney(Math.round((r.minutes / 60) * r.rate), r.currency)}
                </span>
                <Button variant="ghost" size="icon" onClick={() => remove(r.id)} className="h-8 w-8 text-ink-tertiary hover:text-crimson" aria-label="Remove entry">
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
