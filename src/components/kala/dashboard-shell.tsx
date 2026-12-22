'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Wordmark } from './wordmark'
import { NAV_ICONS, navForRole } from './navigation'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { LogOut, Menu, X, ExternalLink, ChevronDown } from 'lucide-react'
import { apiPost } from '@/lib/api-client'
import { NotificationBell } from '@/components/notifications/notification-bell'

export interface ShellUser {
  id: string
  name: string
  email: string
  role: string
  emailVerified: boolean
  planName: string
  planKey: string
}

export function DashboardShell({
  user,
  children,
}: {
  user: ShellUser
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = React.useState(false)

  // Admin users manage the platform from /admin
  const isAdmin = user.role === 'ADMIN'
  const items = navForRole(user.role)
  const base = isAdmin ? '/admin' : '/dashboard'

  async function signOut() {
    await apiPost('/api/auth/logout')
    router.push('/')
    router.refresh()
  }

  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const roleLabel: Record<string, string> = {
    CLIENT: 'Client',
    LAWYER: 'Lawyer',
    FIRM_ADMIN: 'Firm admin',
    INSTITUTION: 'Institution',
    ADMIN: 'Administrator',
  }

  const nav = (
    <nav className="flex flex-col gap-0.5 px-3" aria-label="Application">
      {items.map((item) => {
        const Icon = NAV_ICONS[item.icon] ?? NAV_ICONS.overview
        const href = item.href.startsWith('/admin') ? item.href : `${base === '/admin' ? '' : ''}${item.href}`
        const active =
          href === (isAdmin ? '/admin' : '/dashboard')
            ? pathname === href
            : pathname === href || pathname.startsWith(href + '/')
        return (
          <Link
            key={item.href}
            href={href}
            onClick={() => setMobileOpen(false)}
            className={cn(
              'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm kc-transition',
              active
                ? 'bg-gold-tint text-gold-hover font-medium'
                : 'text-ink-secondary hover:bg-surface hover:text-ink'
            )}
          >
            <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-gold' : 'text-ink-tertiary')} />
            <span className="truncate">{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      {/* Top bar */}
      <header className="sticky top-0 z-nav kc-glass-header">
        <div className="flex h-16 items-center justify-between gap-4 px-4 md:px-6">
          <div className="flex items-center gap-3">
            <button
              className="rounded-full border border-hairline p-2 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4 text-ink" />
            </button>
            <Wordmark size="sm" href={isAdmin ? '/admin' : '/dashboard'} />
            <span className="hidden rounded-full border border-hairline bg-elevated px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink-secondary sm:inline">
              {isAdmin ? 'Console' : 'Kala OS'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <NotificationBell />
            {!isAdmin && (
              <Button
                asChild
                variant="outline"
                size="sm"
                className="hidden rounded-full md:inline-flex"
              >
                <Link href="/" target="_blank">
                  Public site
                  <ExternalLink className="ml-1 h-3 w-3" />
                </Link>
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2.5 rounded-full border border-hairline bg-elevated py-1 pl-1 pr-3 kc-transition hover:border-hairline-strong">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-dark-canvas text-[11px] font-semibold text-gold-bright">
                    {initials}
                  </span>
                  <span className="hidden text-left sm:block">
                    <span className="block max-w-[160px] truncate text-[13px] font-medium leading-tight text-ink">
                      {user.name}
                    </span>
                    <span className="block text-[11px] leading-tight text-ink-tertiary">
                      {roleLabel[user.role] ?? user.role} · {user.planName}
                    </span>
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-ink-tertiary" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="text-sm font-medium text-ink">{user.name}</div>
                  <div className="truncate text-xs font-normal text-ink-tertiary">{user.email}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {!isAdmin && (
                  <>
                    <DropdownMenuItem asChild>
                      <Link href={user.role === 'LAWYER' ? '/dashboard/profile' : '/dashboard/settings'}>
                        Profile and account
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard/settings">Security and sessions</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard/billing">Plan and billing</Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                <DropdownMenuItem onClick={signOut} className="text-crimson">
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Desktop sidebar */}
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 border-r border-hairline bg-canvas lg:block">
          <div className="scroll-slim flex h-full flex-col overflow-y-auto py-4">
            {nav}
            <div className="mt-auto px-6 pt-6">
              <div className="rounded-xl bg-surface p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-tertiary">
                  Plan
                </p>
                <p className="mt-1 text-sm font-medium text-ink">{user.planName}</p>
                {!isAdmin && user.planKey === 'FREE' && (
                  <Link
                    href="/dashboard/billing"
                    className="mt-2 inline-block text-xs font-medium text-gold hover:text-gold-hover kc-transition"
                  >
                    Upgrade plan
                  </Link>
                )}
              </div>
            </div>
          </div>
        </aside>

        {/* Mobile sidebar */}
        {mobileOpen && (
          <div className="fixed inset-0 z-[60] lg:hidden">
            <div
              className="absolute inset-0 bg-dark-canvas/40"
              onClick={() => setMobileOpen(false)}
            />
            <div className="absolute left-0 top-0 h-full w-72 border-r border-hairline bg-canvas shadow-xl">
              <div className="flex h-16 items-center justify-between px-4">
                <Wordmark size="sm" />
                <button
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full border border-hairline p-2"
                  aria-label="Close navigation"
                >
                  <X className="h-4 w-4 text-ink" />
                </button>
              </div>
              <div className="scroll-slim h-[calc(100%-4rem)] overflow-y-auto py-3">{nav}</div>
            </div>
          </div>
        )}

        {/* Content */}
        <main className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-6xl px-4 py-8 md:px-8">{children}</div>
        </main>
      </div>
    </div>
  )
}
