// Canonical status and role constants for Kala Court.
// Values are stored as strings in the database. Keep them identical there.

export const ROLES = {
  CLIENT: 'CLIENT',
  LAWYER: 'LAWYER',
  FIRM_ADMIN: 'FIRM_ADMIN',
  INSTITUTION: 'INSTITUTION',
  ADMIN: 'ADMIN',
} as const

export type Role = (typeof ROLES)[keyof typeof ROLES]

export const USER_STATUS = {
  PENDING_VERIFICATION: 'PENDING_VERIFICATION',
  ACTIVE: 'ACTIVE',
  SUSPENDED: 'SUSPENDED',
  DEACTIVATED: 'DEACTIVATED',
} as const

export const VERIFICATION_STATUS = {
  UNVERIFIED: 'UNVERIFIED',
  PENDING: 'PENDING',
  VERIFIED: 'VERIFIED',
  REJECTED: 'REJECTED',
} as const

export const MATTER_STATUS = {
  INTAKE: 'INTAKE',
  ACTIVE: 'ACTIVE',
  PENDING: 'PENDING',
  ON_HOLD: 'ON_HOLD',
  HEARING_SCHEDULED: 'HEARING_SCHEDULED',
  CLOSED: 'CLOSED',
  ARCHIVED: 'ARCHIVED',
} as const

export const PRIORITY = {
  LOW: 'LOW',
  NORMAL: 'NORMAL',
  HIGH: 'HIGH',
  URGENT: 'URGENT',
} as const

export const TASK_STATUS = {
  TODO: 'TODO',
  IN_PROGRESS: 'IN_PROGRESS',
  DONE: 'DONE',
  CANCELLED: 'CANCELLED',
} as const

export const CONSULTATION_STATUS = {
  REQUESTED: 'REQUESTED',
  ACCEPTED: 'ACCEPTED',
  DECLINED: 'DECLINED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const

export const ENGAGEMENT_STATUS = {
  PROPOSED: 'PROPOSED',
  ACCEPTED: 'ACCEPTED',
  ACTIVE: 'ACTIVE',
  COMPLETED: 'COMPLETED',
  TERMINATED: 'TERMINATED',
} as const

export const APPOINTMENT_STATUS = {
  REQUESTED: 'REQUESTED',
  CONFIRMED: 'CONFIRMED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const

export const EVIDENCE_TYPE = {
  PHOTO: 'PHOTO',
  VIDEO: 'VIDEO',
  AUDIO: 'AUDIO',
  DOCUMENT: 'DOCUMENT',
  OTHER: 'OTHER',
} as const

export const EVIDENCE_ACTION = {
  UPLOADED: 'UPLOADED',
  VIEWED: 'VIEWED',
  SHARED: 'SHARED',
  EXPORTED: 'EXPORTED',
  HASH_VERIFIED: 'HASH_VERIFIED',
  LOCKED: 'LOCKED',
  NOTE: 'NOTE',
} as const

export const INVOICE_STATUS = {
  DRAFT: 'DRAFT',
  ISSUED: 'ISSUED',
  PAID: 'PAID',
  OVERDUE: 'OVERDUE',
  CANCELLED: 'CANCELLED',
  REFUNDED: 'REFUNDED',
} as const

export const INVOICE_TYPE = {
  SUBSCRIPTION: 'SUBSCRIPTION',
  SERVICE: 'SERVICE',
  CONSULTATION: 'CONSULTATION',
  STORAGE: 'STORAGE',
} as const

export const RESEARCH_TYPE = {
  STATUTE: 'STATUTE',
  CASE_LAW: 'CASE_LAW',
  GUIDE: 'GUIDE',
  ARTICLE: 'ARTICLE',
  DICTIONARY: 'DICTIONARY',
  PROCEDURE: 'PROCEDURE',
} as const

export const AI_MODES = {
  ASSISTANT: 'ASSISTANT',
  SUMMARIZE: 'SUMMARIZE',
  CLAUSES: 'CLAUSES',
  COMPARE: 'COMPARE',
  CHRONOLOGY: 'CHRONOLOGY',
  ARGUMENTS: 'ARGUMENTS',
} as const

export const AI_ACTIONS = {
  CHAT: 'CHAT',
  SUMMARIZE: 'SUMMARIZE',
  CLAUSE_DETECTION: 'CLAUSE_DETECTION',
  COMPARE: 'COMPARE',
  CHRONOLOGY: 'CHRONOLOGY',
  ARGUMENTS: 'ARGUMENTS',
  NOTICE_DRAFT: 'NOTICE_DRAFT',
} as const

export const COUNTRIES = [
  'Pakistan',
  'United Arab Emirates',
  'United Kingdom',
  'United States',
  'Saudi Arabia',
  'Canada',
  'Australia',
  'Singapore',
  'Malaysia',
  'Qatar',
] as const

export const PAKISTAN_PROVINCES = [
  'Punjab',
  'Sindh',
  'Khyber Pakhtunkhwa',
  'Balochistan',
  'Islamabad Capital Territory',
  'Gilgit-Baltistan',
  'Azad Jammu and Kashmir',
] as const

export const LANGUAGES = [
  'English',
  'Urdu',
  'Punjabi',
  'Sindhi',
  'Pashto',
  'Balochi',
  'Arabic',
  'Saraiki',
] as const

export const PRACTICE_AREA_KEYS = [
  'civil',
  'criminal',
  'family',
  'property',
  'corporate',
  'tax',
  'labor',
  'immigration',
  'intellectual_property',
  'constitutional',
  'banking',
  'cyber',
] as const

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024 // 10 MB per file

export const SESSION_COOKIE = process.env.SESSION_COOKIE_NAME || 'kala_session'
export const SESSION_TTL_DAYS = 30
