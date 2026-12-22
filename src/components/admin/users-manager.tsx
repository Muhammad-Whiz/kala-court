'use client'

import * as React from 'react'
import { apiGet, apiPatch, formatDate, formatDateTime } from '@/lib/api-client'
import { useToast } from '@/hooks/use-toast'
import { StatusBadge } from '@/components/kala/status-badge'
import { EmptyState } from '@/components/kala/empty-state'
import {
  Paginated,
  PaginationBar,
  SearchInput,
  StatusFilter,
  TableSkeleton,
  ConfirmDialog,
  useDebounced,
} from './kit'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { MoreHorizontal, ShieldBan, ShieldCheck, UserRound } from 'lucide-react'

interface AdminUserRow {
  id: string
  name: string
  email: string
  role: string
  status: string
  emailVerified: boolean
  city: string | null
  createdAt: string
  lastLoginAt: string | null
  matterCount: number
  plan: { key: string; name: string; status: string } | null
}

const ROLE_OPTIONS = [
  { value: 'CLIENT', label: 'Clients' },
  { value: 'LAWYER', label: 'Lawyers' },
  { value: 'FIRM_ADMIN', label: 'Firm admins' },
  { value: 'INSTITUTION', label: 'Institutions' },
  { value: 'ADMIN', label: 'Admins' },
]

const STATUS_OPTIONS = [
  { value: 'PENDING_VERIFICATION', label: 'Pending verification' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'SUSPENDED', label: 'Suspended' },
  { value: 'DEACTIVATED', label: 'Deactivated' },
]

const PAGE_SIZE = 20

type ActionKind = 'SUSPEND' | 'ACTIVATE' | 'DEACTIVATE' | null

export function UsersManager() {
  const { toast } = useToast()
  const [search, setSearch] = React.useState('')
  const [role, setRole] = React.useState('ALL')
  const [status, setStatus] = React.useState('ALL')
  const [page, setPage] = React.useState(1)
  const debouncedSearch = useDebounced(search)

  const [data, setData] = React.useState<Paginated<AdminUserRow> | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  const [actionKind, setActionKind] = React.useState<ActionKind>(null)
  const [actionUser, setActionUser] = React.useState<AdminUserRow | null>(null)
  const [reason, setReason] = React.useState('')
  const [busy, setBusy] = React.useState(false)

  React.useEffect(() => {
    setPage(1)
  }, [debouncedSearch, role, status])

  const load = React.useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
      })
      if (debouncedSearch.trim()) params.set('q', debouncedSearch.trim())
      if (role !== 'ALL') params.set('role', role)
      if (status !== 'ALL') params.set('status', status)
      const result = await apiGet<Paginated<AdminUserRow>>(`/api/admin/users?${params.toString()}`)
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users')
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, role, status, page])

  React.useEffect(() => {
    void load()
  }, [load])

  function openAction(kind: Exclude<ActionKind, null>, user: AdminUserRow) {
    setActionKind(kind)
    setActionUser(user)
    setReason('')
  }

  function closeAction() {
    setActionKind(null)
    setActionUser(null)
    setReason('')
  }

  async function confirmAction() {
    if (!actionUser || !actionKind) return
    setBusy(true)
    try {
      const targetStatus =
        actionKind === 'SUSPEND' ? 'SUSPENDED' : actionKind === 'DEACTIVATE' ? 'DEACTIVATED' : 'ACTIVE'
      await apiPatch(`/api/admin/users/${actionUser.id}`, {
        status: targetStatus,
        ...(reason.trim() ? { reason: reason.trim() } : {}),
      })
      toast({
        title: 'User updated',
        description: `${actionUser.email} is now ${targetStatus.toLowerCase().replaceAll('_', ' ')}.`,
      })
      closeAction()
      await load()
    } catch (err) {
      toast({
        title: 'Action failed',
        description: err instanceof Error ? err.message : 'Could not update the user.',
        variant: 'destructive',
      })
    } finally {
      setBusy(false)
    }
  }

  const dialogCopy: Record<Exclude<ActionKind, null>, { title: string; description: string; confirm: string; destructive: boolean; withReason: boolean }> = {
    SUSPEND: {
      title: 'Suspend this user?',
      description: 'The user will be signed out immediately and cannot sign in until reactivated. Their data is kept.',
      confirm: 'Suspend user',
      destructive: true,
      withReason: true,
    },
    DEACTIVATE: {
      title: 'Deactivate this user?',
      description: 'The account will be marked deactivated and the user will lose access. Their data is kept.',
      confirm: 'Deactivate user',
      destructive: true,
      withReason: true,
    },
    ACTIVATE: {
      title: 'Activate this user?',
      description: 'The user will be able to sign in and use the platform again.',
      confirm: 'Activate user',
      destructive: false,
      withReason: false,
    },
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search name, email or city"
          ariaLabel="Search users"
        />
        <div className="flex flex-col gap-3 sm:flex-row">
          <StatusFilter value={role} onChange={setRole} options={ROLE_OPTIONS} allLabel="All roles" />
          <StatusFilter value={status} onChange={setStatus} options={STATUS_OPTIONS} />
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={8} />
      ) : error ? (
        <EmptyState icon={UserRound} title="Users unavailable" description={error} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={UserRound}
          title="No users match"
          description="Adjust the search or filters. New users appear here as they register."
        />
      ) : (
        <>
          <div className="kc-card overflow-hidden">
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">User</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Role</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Status</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Matters</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Plan</TableHead>
                    <TableHead className="px-4 text-[11px] uppercase tracking-wide text-ink-tertiary">Joined</TableHead>
                    <TableHead className="px-4 text-right text-[11px] uppercase tracking-wide text-ink-tertiary">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.items.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="px-4">
                        <span className="text-sm font-medium text-ink">{user.name}</span>
                        <span className="block text-xs text-ink-tertiary">{user.email}</span>
                      </TableCell>
                      <TableCell className="px-4 text-sm text-ink-secondary">
                        {user.role.replaceAll('_', ' ')}
                        {user.emailVerified ? (
                          <span className="ml-2 inline-flex items-center rounded-full bg-verified-tint px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-verified">
                            Email verified
                          </span>
                        ) : (
                          <span className="ml-2 inline-flex items-center rounded-full bg-surface px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-tertiary">
                            Email unverified
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="px-4">
                        <StatusBadge status={user.status} />
                      </TableCell>
                      <TableCell className="tnum px-4 text-sm text-ink-secondary">{user.matterCount}</TableCell>
                      <TableCell className="px-4 text-sm text-ink-secondary">
                        {user.plan ? (
                          <>
                            {user.plan.name}
                            <span className="block text-xs text-ink-tertiary">{user.plan.status.replaceAll('_', ' ').toLowerCase()}</span>
                          </>
                        ) : (
                          'Free'
                        )}
                      </TableCell>
                      <TableCell className="px-4 text-xs text-ink-secondary">
                        <span className="tnum">{formatDate(user.createdAt)}</span>
                        <span className="block text-ink-tertiary">
                          {user.lastLoginAt ? `Last login ${formatDateTime(user.lastLoginAt)}` : 'Never signed in'}
                        </span>
                      </TableCell>
                      <TableCell className="px-4 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" aria-label={`Actions for ${user.name}`}>
                              <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-52">
                            <DropdownMenuLabel className="text-xs normal-case text-ink-tertiary">
                              {user.email}
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            {user.status !== 'ACTIVE' && (
                              <DropdownMenuItem onClick={() => openAction('ACTIVATE', user)}>
                                <ShieldCheck className="mr-2 h-4 w-4 text-verified" aria-hidden="true" />
                                Activate
                              </DropdownMenuItem>
                            )}
                            {user.status !== 'SUSPENDED' && user.status !== 'DEACTIVATED' && (
                              <>
                                <DropdownMenuItem onClick={() => openAction('SUSPEND', user)}>
                                  <ShieldBan className="mr-2 h-4 w-4 text-crimson" aria-hidden="true" />
                                  Suspend
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => openAction('DEACTIVATE', user)}>
                                  <ShieldBan className="mr-2 h-4 w-4 text-crimson" aria-hidden="true" />
                                  Deactivate
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="divide-y divide-hairline md:hidden">
              {data.items.map((user) => (
                <div key={user.id} className="flex flex-col gap-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-ink">{user.name}</p>
                      <p className="text-xs text-ink-tertiary">{user.email}</p>
                    </div>
                    <StatusBadge status={user.status} />
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[11px] text-ink-secondary">
                    <span className="rounded-full bg-surface px-2 py-0.5">{user.role.replaceAll('_', ' ')}</span>
                    <span className="rounded-full bg-surface px-2 py-0.5 tnum">{user.matterCount} matters</span>
                    <span className="rounded-full bg-surface px-2 py-0.5">
                      {user.plan ? user.plan.name : 'Free'}
                    </span>
                    <span className="rounded-full bg-surface px-2 py-0.5 tnum">Joined {formatDate(user.createdAt)}</span>
                  </div>
                  <div className="flex gap-2">
                    {user.status !== 'ACTIVE' && (
                      <Button variant="outline" size="sm" onClick={() => openAction('ACTIVATE', user)}>
                        Activate
                      </Button>
                    )}
                    {user.status !== 'SUSPENDED' && user.status !== 'DEACTIVATED' && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-crimson"
                          onClick={() => openAction('SUSPEND', user)}
                        >
                          Suspend
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-crimson"
                          onClick={() => openAction('DEACTIVATE', user)}
                        >
                          Deactivate
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <PaginationBar
            page={data.page}
            pages={data.pages}
            total={data.total}
            onPage={setPage}
            label="users"
          />
        </>
      )}

      {actionUser && actionKind && (
        <ConfirmDialog
          open
          onOpenChange={(next) => {
            if (!next) closeAction()
          }}
          title={dialogCopy[actionKind].title}
          description={dialogCopy[actionKind].description}
          confirmLabel={dialogCopy[actionKind].confirm}
          destructive={dialogCopy[actionKind].destructive}
          busy={busy}
          onConfirm={() => void confirmAction()}
        >
          {dialogCopy[actionKind].withReason ? (
            <div className="space-y-1.5">
              <Label htmlFor="user-action-reason" className="text-sm text-ink">
                Reason, recorded in the audit log
              </Label>
              <Textarea
                id="user-action-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="For example: repeated payment failure, policy violation"
                rows={3}
                maxLength={500}
              />
            </div>
          ) : null}
        </ConfirmDialog>
      )}
    </div>
  )
}
