'use client'

// Create dialog for /api/matters. Clients create their own matter; lawyers
// open one for a connected client (accepted consultation or active engagement).

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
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
import { useToast } from '@/hooks/use-toast'
import { PRIORITY, MATTER_STATUS } from '@/lib/constants'
import type { UserOption, PracticeAreaOption } from './types'

const NONE_SENTINEL = '__none__'

const PRIORITY_LABELS: Record<string, string> = {
  LOW: 'Low',
  NORMAL: 'Normal',
  HIGH: 'High',
  URGENT: 'Urgent',
}

export function CreateMatterDialog({
  isLawyer,
  clientOptions,
  practiceAreaOptions,
  open,
  onOpenChange,
  onCreated,
}: {
  isLawyer: boolean
  clientOptions: UserOption[]
  practiceAreaOptions: PracticeAreaOption[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: () => void
}) {
  const { toast } = useToast()
  const [pending, setPending] = useState(false)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [practiceAreaKey, setPracticeAreaKey] = useState(NONE_SENTINEL)
  const [jurisdiction, setJurisdiction] = useState('')
  const [opposingParty, setOpposingParty] = useState('')
  const [priority, setPriority] = useState<string>(PRIORITY.NORMAL)
  const [clientUserId, setClientUserId] = useState('')
  const [courtName, setCourtName] = useState('')
  const [courtCaseNumber, setCourtCaseNumber] = useState('')

  function resetForm() {
    setTitle('')
    setDescription('')
    setPracticeAreaKey(NONE_SENTINEL)
    setJurisdiction('')
    setOpposingParty('')
    setPriority(PRIORITY.NORMAL)
    setClientUserId('')
    setCourtName('')
    setCourtCaseNumber('')
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    try {
      const payload: Record<string, unknown> = {
        title: title.trim(),
        description: description.trim() || undefined,
        practiceAreaKey: practiceAreaKey === NONE_SENTINEL ? undefined : practiceAreaKey,
        jurisdiction: jurisdiction.trim() || undefined,
        opposingParty: opposingParty.trim() || undefined,
        priority,
      }
      if (isLawyer) {
        payload.clientUserId = clientUserId
        payload.courtName = courtName.trim() || undefined
        payload.courtCaseNumber = courtCaseNumber.trim() || undefined
      }

      const result = await apiPost<{ matter: { reference: string } }>('/api/matters', payload)
      toast({
        title: 'Matter created',
        description: `${result.matter.reference} is now open in intake.`,
      })
      resetForm()
      onOpenChange(false)
      onCreated()
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : 'The matter could not be created'
      toast({
        title: 'Could not create matter',
        description: message,
        variant: 'destructive',
      })
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!pending) onOpenChange(next)
      }}
    >
      <DialogTrigger asChild>
        <Button className="rounded-full">
          <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
          New matter
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto scroll-slim sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-display text-xl text-ink">
            {isLawyer ? 'Open a matter for a client' : 'Open a new matter'}
          </DialogTitle>
          <DialogDescription>
            {isLawyer
              ? 'You can open a matter for a client who has an accepted consultation or an active engagement with you.'
              : 'Describe your case in a few lines. It starts in intake, and a lawyer can take it forward from there.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          {isLawyer ? (
            <div className="space-y-1.5">
              <Label htmlFor="matter-client">Client</Label>
              {clientOptions.length === 0 ? (
                <p className="rounded-lg border border-dashed border-hairline-strong bg-elevated px-3 py-2.5 text-xs text-ink-secondary">
                  No connected clients yet. A client must have an accepted consultation or an
                  active engagement with you before a matter can be opened.
                </p>
              ) : (
                <Select value={clientUserId} onValueChange={setClientUserId} required>
                  <SelectTrigger id="matter-client" aria-label="Client">
                    <SelectValue placeholder="Select a client" />
                  </SelectTrigger>
                  <SelectContent className="max-h-64 scroll-slim">
                    {clientOptions.map((client) => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.name} ({client.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="matter-title">Title</Label>
            <Input
              id="matter-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Short summary, e.g. Property possession dispute"
              required
              minLength={3}
              maxLength={160}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="matter-description">Description</Label>
            <Textarea
              id="matter-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What happened, when, and what you need. Optional at this stage."
              rows={4}
              maxLength={4000}
            />
            <p className="text-right text-[11px] text-ink-tertiary tnum">
              {description.length}/4000
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="matter-practice-area">Practice area</Label>
              <Select value={practiceAreaKey} onValueChange={setPracticeAreaKey}>
                <SelectTrigger id="matter-practice-area" aria-label="Practice area">
                  <SelectValue placeholder="Not set" />
                </SelectTrigger>
                <SelectContent className="max-h-64 scroll-slim">
                  <SelectItem value={NONE_SENTINEL}>Not set</SelectItem>
                  {practiceAreaOptions.map((area) => (
                    <SelectItem key={area.key} value={area.key}>
                      {area.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="matter-priority">Priority</Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger id="matter-priority" aria-label="Priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(PRIORITY).map((value) => (
                    <SelectItem key={value} value={value}>
                      {PRIORITY_LABELS[value]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="matter-jurisdiction">Jurisdiction</Label>
              <Input
                id="matter-jurisdiction"
                value={jurisdiction}
                onChange={(event) => setJurisdiction(event.target.value)}
                placeholder="City or region"
                maxLength={120}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="matter-opposing-party">Opposing party</Label>
              <Input
                id="matter-opposing-party"
                value={opposingParty}
                onChange={(event) => setOpposingParty(event.target.value)}
                placeholder="Name of the other side"
                maxLength={160}
              />
            </div>
          </div>

          {isLawyer ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="matter-court">Court</Label>
                <Input
                  id="matter-court"
                  value={courtName}
                  onChange={(event) => setCourtName(event.target.value)}
                  placeholder="e.g. Lahore High Court"
                  maxLength={160}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="matter-case-number">Court case number</Label>
                <Input
                  id="matter-case-number"
                  value={courtCaseNumber}
                  onChange={(event) => setCourtCaseNumber(event.target.value)}
                  placeholder="If already filed"
                  maxLength={80}
                />
              </div>
            </div>
          ) : null}

          <p className="text-xs text-ink-tertiary">
            The matter opens with status {MATTER_STATUS.INTAKE.toLowerCase()}. Status, court
            details and priority are managed by the lawyer once assigned.
          </p>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="rounded-full"
              onClick={() => onOpenChange(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="rounded-full"
              disabled={pending || (isLawyer && clientOptions.length === 0) || (isLawyer && !clientUserId)}
            >
              {pending ? 'Opening...' : 'Open matter'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
