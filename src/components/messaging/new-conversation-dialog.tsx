'use client'

// Dialog for starting a new conversation: pick a counterparty from the people
// I already share a legal relationship with.

import * as React from 'react'
import { apiGet, apiPost } from '@/lib/api-client'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { EmptyState } from '@/components/kala/empty-state'
import { Handshake, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { initialsOf, roleLabel, type Contact } from './types'

export function NewConversationDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: (conversationId: string) => void
}) {
  const { toast } = useToast()
  const [contacts, setContacts] = React.useState<Contact[] | null>(null)
  const [contactsError, setContactsError] = React.useState<string | null>(null)
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [creating, setCreating] = React.useState(false)

  React.useEffect(() => {
    if (!open) return
    let cancelled = false
    setContacts(null)
    setContactsError(null)
    setSelectedId(null)
    apiGet<{ contacts: Contact[] }>('/api/calendar/contacts')
      .then((data) => {
        if (cancelled) return
        setContacts(data.contacts)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setContactsError(
          error instanceof Error ? error.message : 'Could not load your contacts.'
        )
      })
    return () => {
      cancelled = true
    }
  }, [open])

  async function startConversation() {
    if (!selectedId) return
    setCreating(true)
    try {
      const data = await apiPost<{ id: string }>('/api/conversations', {
        withUserId: selectedId,
      })
      toast({
        title: 'Conversation ready',
        description: 'Your confidential thread is open. Messages stay inside Kala Court.',
      })
      onCreated(data.id)
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Could not start conversation',
        description:
          error instanceof Error
            ? error.message
            : 'Something went wrong. Please try again.',
      })
    } finally {
      setCreating(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-ink">New conversation</DialogTitle>
          <DialogDescription>
            You can message clients and lawyers you already work with through a
            matter, consultation or engagement.
          </DialogDescription>
        </DialogHeader>

        {contacts === null && contactsError === null ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-ink-secondary">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading contacts
          </div>
        ) : contactsError !== null ? (
          <div className="rounded-xl border border-crimson/25 bg-crimson-tint p-4 text-sm text-crimson">
            {contactsError}
          </div>
        ) : contacts !== null && contacts.length === 0 ? (
          <EmptyState
            icon={Handshake}
            className="border-0 bg-canvas py-8"
            title="No contacts yet"
            description="Start with a consultation or engagement, then you can message here."
          />
        ) : contacts !== null ? (
          <ScrollArea className="max-h-72 pr-3">
            <ul className="flex flex-col gap-1.5" role="listbox" aria-label="Choose a counterparty">
              {contacts.map((contact) => {
                const selected = contact.id === selectedId
                return (
                  <li key={contact.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => setSelectedId(contact.id)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left kc-transition',
                        selected
                          ? 'border-gold/40 bg-gold-tint'
                          : 'border-hairline bg-elevated hover:border-hairline-strong'
                      )}
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-dark-canvas text-[11px] font-semibold text-gold-bright">
                        {initialsOf(contact.name)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-ink">
                          {contact.name}
                        </span>
                        <span className="block text-xs text-ink-tertiary">
                          {roleLabel(contact.role)}
                        </span>
                      </span>
                      {selected ? (
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full bg-gold"
                          aria-hidden="true"
                        />
                      ) : null}
                    </button>
                  </li>
                )
              })}
            </ul>
          </ScrollArea>
        ) : null}

        <DialogFooter>
          <Button
            type="button"
            onClick={startConversation}
            disabled={!selectedId || creating}
            className="rounded-full"
          >
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Start conversation
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
