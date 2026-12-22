'use client'

import * as React from 'react'
import { HardDrive, ShieldCheck } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'
import { formatBytes } from '@/lib/api-client'
import { CATEGORY_LABELS, HASH_DISCLAIMER, type VaultStats } from './vault-shared'

// Storage usage card: plan meter, file count and an honest note about what
// hashing proves. Numbers come straight from /api/documents/stats.

export function StorageCard({
  stats,
  loading,
  className,
}: {
  stats: VaultStats | null
  loading: boolean
  className?: string
}) {
  const limitBytes = stats ? stats.planLimitStorageMb * 1024 * 1024 : 0
  const percent =
    stats && limitBytes > 0 ? Math.min(100, Math.round((stats.totalBytes / limitBytes) * 100)) : 0
  const nearLimit = percent >= 85

  return (
    <section
      className={cn('kc-card p-5', className)}
      aria-label="Vault storage usage"
    >
      <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold-tint">
              <HardDrive className="h-4 w-4 text-gold" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg leading-tight text-ink">Vault storage</h2>
              <p className="text-xs text-ink-tertiary">
                {stats ? `Plan: ${stats.planName}` : 'Plan usage loads here'}
              </p>
            </div>
          </div>

          {loading && !stats ? (
            <div className="mt-4 space-y-3">
              <Skeleton className="h-2 w-full" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ) : stats ? (
            <>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="tnum font-display text-2xl text-ink">
                  {formatBytes(stats.totalBytes)}
                </span>
                <span className="tnum text-sm text-ink-tertiary">
                  of {stats.planLimitStorageMb} MB used
                </span>
              </div>
              <Progress
                value={percent}
                aria-label={`Storage ${percent} percent used`}
                className={cn('mt-3 h-2', nearLimit && 'bg-crimson-tint')}
              />
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="tnum text-ink-tertiary">{percent}% used</span>
                <span className="tnum text-ink-tertiary">
                  {stats.count} active file{stats.count === 1 ? '' : 's'}
                </span>
              </div>
              {nearLimit ? (
                <p className="mt-2 text-xs font-medium text-crimson">
                  You are close to the {stats.planLimitStorageMb} MB limit on the {stats.planName} plan. Archive or delete files, or upgrade.
                </p>
              ) : null}
            </>
          ) : (
            <p className="mt-4 text-sm text-ink-secondary">
              Storage usage could not be loaded. Reload the page to try again.
            </p>
          )}
        </div>

        <div className="w-full shrink-0 md:max-w-[340px]">
          {stats && stats.byCategory.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {stats.byCategory.map((row) => (
                <span
                  key={row.category}
                  className="tnum rounded-full border border-hairline bg-surface px-2.5 py-1 text-[11px] text-ink-secondary"
                >
                  {CATEGORY_LABELS[row.category] ?? row.category}: {row.count}
                </span>
              ))}
            </div>
          ) : null}
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-hairline bg-surface p-3">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
            <p className="text-[11px] leading-relaxed text-ink-secondary">
              Every file carries a SHA-256 fingerprint. {HASH_DISCLAIMER}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
