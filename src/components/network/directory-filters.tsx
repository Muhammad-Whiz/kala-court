'use client'

import * as React from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Search, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { COUNTRIES, LANGUAGES } from '@/lib/constants'
import { PRACTICE_AREAS } from './practice-areas'

// Directory filter bar. Text inputs debounce and selects push immediately.
// The verified-only switch is intentionally fixed on: the public directory
// only ever lists bar-verified lawyers, so there is nothing to toggle.
export function DirectoryFilters() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [q, setQ] = React.useState(searchParams.get('q') ?? '')
  const [city, setCity] = React.useState(searchParams.get('city') ?? '')

  const push = React.useCallback(
    (updates: Record<string, string>) => {
      const params = new URLSearchParams(searchParams.toString())
      for (const [key, value] of Object.entries(updates)) {
        if (value) params.set(key, value)
        else params.delete(key)
      }
      params.delete('page')
      const query = params.toString()
      router.push(query ? `/find-a-lawyer?${query}` : '/find-a-lawyer', { scroll: false })
    },
    [router, searchParams]
  )

  // Debounced search on the text fields.
  React.useEffect(() => {
    const handle = setTimeout(() => {
      const currentQ = searchParams.get('q') ?? ''
      const currentCity = searchParams.get('city') ?? ''
      if (q.trim() !== currentQ || city.trim() !== currentCity) {
        push({ q: q.trim(), city: city.trim() })
      }
    }, 450)
    return () => clearTimeout(handle)
  }, [q, city, push, searchParams])

  const activeFilters =
    ['q', 'city', 'country', 'practice', 'language']
      .map((key) => ({ key, value: searchParams.get(key) ?? '' }))
      .filter((entry) => entry.value !== '')

  function selectValue(key: string): string {
    return searchParams.get(key) ?? 'all'
  }

  return (
    <div className="kc-panel p-4 md:p-5">
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        <label className="relative block">
          <span className="sr-only">Search lawyers</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-tertiary"
            aria-hidden="true"
          />
          <Input
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="Search name, focus, background"
            className="border-hairline-strong bg-elevated pl-9"
            aria-label="Search lawyers by name, focus or background"
          />
        </label>

        <label className="relative block">
          <span className="sr-only">City</span>
          <Input
            value={city}
            onChange={(event) => setCity(event.target.value)}
            placeholder="City, e.g. Lahore"
            className="border-hairline-strong bg-elevated"
            aria-label="Filter by city"
          />
        </label>

        <Select
          value={selectValue('country')}
          onValueChange={(value) => push({ country: value === 'all' ? '' : value })}
        >
          <SelectTrigger className="border-hairline-strong bg-elevated" aria-label="Filter by country">
            <SelectValue placeholder="Country" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All countries</SelectItem>
            {COUNTRIES.map((country) => (
              <SelectItem key={country} value={country}>
                {country}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={selectValue('practice')}
          onValueChange={(value) => push({ practice: value === 'all' ? '' : value })}
        >
          <SelectTrigger className="border-hairline-strong bg-elevated" aria-label="Filter by practice area">
            <SelectValue placeholder="Practice area" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All practice areas</SelectItem>
            {PRACTICE_AREAS.map((area) => (
              <SelectItem key={area.key} value={area.key}>
                {area.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={selectValue('language')}
          onValueChange={(value) => push({ language: value === 'all' ? '' : value })}
        >
          <SelectTrigger className="border-hairline-strong bg-elevated" aria-label="Filter by language">
            <SelectValue placeholder="Language" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All languages</SelectItem>
            {LANGUAGES.map((language) => (
              <SelectItem key={language} value={language}>
                {language}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex items-center gap-3 md:col-span-1 lg:col-span-3 lg:justify-end">
          <div className="flex items-center gap-2.5">
            <Switch checked disabled aria-label="Verified lawyers only" />
            <span className="text-xs font-medium text-ink-secondary">
              Verified lawyers only
            </span>
          </div>
          {activeFilters.length > 0 ? (
            <button
              type="button"
              onClick={() => router.push('/find-a-lawyer', { scroll: false })}
              className="inline-flex items-center gap-1 rounded-full border border-hairline px-3 py-1 text-xs font-medium text-ink-secondary kc-transition hover:border-crimson hover:text-crimson"
            >
              <X className="h-3 w-3" aria-hidden="true" />
              Clear filters
            </button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
