// Local practice area labels for the Kala Network module.
// Keys intentionally match PRACTICE_AREA_KEYS in src/lib/constants.ts so
// directory filters can substring-match against LawyerProfile.specializations.

import { PRACTICE_AREA_KEYS } from '@/lib/constants'

export interface PracticeAreaOption {
  key: string
  label: string
}

export const PRACTICE_AREAS: PracticeAreaOption[] = [
  { key: 'civil', label: 'Civil Litigation' },
  { key: 'criminal', label: 'Criminal Defense' },
  { key: 'family', label: 'Family Law' },
  { key: 'property', label: 'Property and Real Estate' },
  { key: 'corporate', label: 'Corporate and Commercial' },
  { key: 'tax', label: 'Taxation' },
  { key: 'labor', label: 'Labor and Employment' },
  { key: 'immigration', label: 'Immigration' },
  { key: 'intellectual_property', label: 'Intellectual Property' },
  { key: 'constitutional', label: 'Constitutional Law' },
  { key: 'banking', label: 'Banking and Finance' },
  { key: 'cyber', label: 'Cyber Crime' },
]

export const PRACTICE_AREA_KEYS_LOCAL: readonly string[] = PRACTICE_AREA_KEYS

const LABEL_BY_KEY = new Map(PRACTICE_AREAS.map((area) => [area.key, area.label]))

export function practiceAreaLabel(key: string): string {
  return LABEL_BY_KEY.get(key) ?? key
}

export const FEE_STRUCTURES = [
  { key: 'HOURLY', label: 'Hourly rate' },
  { key: 'FIXED', label: 'Fixed fee' },
  { key: 'RETAINER', label: 'Retainer' },
  { key: 'PRO_BONO', label: 'Pro bono' },
] as const

export const CONSULTATION_MODES = [
  { key: 'VIDEO', label: 'Video call' },
  { key: 'PHONE', label: 'Phone call' },
  { key: 'IN_PERSON', label: 'In person' },
] as const

export const CREDENTIAL_TYPES = [
  { key: 'BAR_LICENSE', label: 'Bar license' },
  { key: 'LAW_DEGREE', label: 'Law degree' },
  { key: 'MEMBERSHIP', label: 'Professional membership' },
  { key: 'IDENTITY', label: 'Identity document' },
] as const

export const WEEK_DAYS = [
  { key: 'mon', label: 'Monday' },
  { key: 'tue', label: 'Tuesday' },
  { key: 'wed', label: 'Wednesday' },
  { key: 'thu', label: 'Thursday' },
  { key: 'fri', label: 'Friday' },
  { key: 'sat', label: 'Saturday' },
  { key: 'sun', label: 'Sunday' },
] as const

export const CONSULTATION_STATUSES = [
  'REQUESTED',
  'ACCEPTED',
  'DECLINED',
  'COMPLETED',
  'CANCELLED',
] as const

export const ENGAGEMENT_STATUSES = [
  'PROPOSED',
  'ACCEPTED',
  'ACTIVE',
  'COMPLETED',
  'TERMINATED',
] as const
