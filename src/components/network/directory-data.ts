import 'server-only'

import { db } from '@/lib/db'
import { VERIFICATION_STATUS } from '@/lib/constants'
import { splitList, firstNameOf, maskIdentifier } from './format-helpers'

export interface DirectoryQuery {
  q?: string
  city?: string
  country?: string
  practice?: string
  language?: string
  page?: number
  pageSize?: number
}

export interface DirectoryLawyer {
  id: string
  slug: string
  name: string
  headline: string | null
  city: string | null
  country: string
  specializations: string[]
  languages: string[]
  yearsExperience: number
  consultationFee: number
  currency: string
  feeStructure: string
  ratingAvg: number
  ratingCount: number
  verificationStatus: string
  acceptingClients: boolean
}

export interface DirectoryResult {
  items: DirectoryLawyer[]
  total: number
  page: number
  pageSize: number
  pageCount: number
}

// The public directory shows only bar-verified lawyers with active accounts.
// SQLite contains is case-insensitive for ASCII, matching the search contract.
export async function fetchDirectoryLawyers(query: DirectoryQuery): Promise<DirectoryResult> {
  const q = (query.q ?? '').trim()
  const city = (query.city ?? '').trim()
  const country = (query.country ?? '').trim()
  const practice = (query.practice ?? '').trim()
  const language = (query.language ?? '').trim()
  const page = Math.max(1, Math.floor(query.page ?? 1) || 1)
  const pageSize = Math.min(48, Math.max(1, Math.floor(query.pageSize ?? 12) || 12))

  const where = {
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    user: { status: 'ACTIVE' },
    ...(q
      ? {
          OR: [
            { user: { name: { contains: q } } },
            { headline: { contains: q } },
            { bio: { contains: q } },
            { specializations: { contains: q } },
          ],
        }
      : {}),
    ...(city ? { city: { contains: city } } : {}),
    ...(country ? { country } : {}),
    ...(practice ? { specializations: { contains: practice } } : {}),
    ...(language ? { languages: { contains: language } } : {}),
  }

  const [rows, total] = await Promise.all([
    db.lawyerProfile.findMany({
      where,
      orderBy: [
        { acceptingClients: 'desc' },
        { ratingCount: 'desc' },
        { ratingAvg: 'desc' },
        { createdAt: 'desc' },
      ],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        userId: true,
        slug: true,
        headline: true,
        city: true,
        country: true,
        specializations: true,
        languages: true,
        yearsExperience: true,
        consultationFee: true,
        currency: true,
        feeStructure: true,
        ratingAvg: true,
        ratingCount: true,
        verificationStatus: true,
        acceptingClients: true,
        user: { select: { name: true } },
      },
    }),
    db.lawyerProfile.count({ where }),
  ])

  const items: DirectoryLawyer[] = rows.map((row) => ({
    id: row.userId,
    slug: row.slug,
    name: row.user.name,
    headline: row.headline,
    city: row.city,
    country: row.country,
    specializations: splitList(row.specializations),
    languages: splitList(row.languages),
    yearsExperience: row.yearsExperience,
    consultationFee: row.consultationFee,
    currency: row.currency,
    feeStructure: row.feeStructure,
    ratingAvg: row.ratingAvg,
    ratingCount: row.ratingCount,
    verificationStatus: row.verificationStatus,
    acceptingClients: row.acceptingClients,
  }))

  return { items, total, page, pageSize, pageCount: Math.max(1, Math.ceil(total / pageSize)) }
}

export interface PublicLawyerProfile {
  slug: string
  name: string
  headline: string | null
  bio: string | null
  education: string | null
  website: string | null
  yearsExperience: number
  city: string | null
  country: string
  specializations: string[]
  languages: string[]
  fees: {
    consultationFee: number
    hourlyRate: number
    feeStructure: string
    currency: string
  }
  ratingAvg: number
  ratingCount: number
  acceptingClients: boolean
  acceptConsultations: boolean
  verifiedAt: Date | null
  userId: string
  credentials: {
    id: string
    type: string
    authority: string
    maskedNumber: string
    issuedDate: Date | null
    expiresAt: Date | null
  }[]
  reviews: {
    id: string
    rating: number
    title: string
    body: string
    createdAt: Date
    response: string | null
    respondedAt: Date | null
    clientFirstName: string
  }[]
}

// Public profile gate: VERIFIED lawyer profile plus an ACTIVE user account.
// Nothing here leaks credential numbers or unpublished reviews.
export async function fetchPublicLawyerProfile(slug: string): Promise<PublicLawyerProfile | null> {
  const profile = await db.lawyerProfile.findFirst({
    where: {
      slug,
      verificationStatus: VERIFICATION_STATUS.VERIFIED,
      user: { status: 'ACTIVE' },
    },
    select: {
      id: true,
      userId: true,
      slug: true,
      headline: true,
      bio: true,
      education: true,
      website: true,
      yearsExperience: true,
      city: true,
      country: true,
      specializations: true,
      languages: true,
      consultationFee: true,
      hourlyRate: true,
      feeStructure: true,
      currency: true,
      ratingAvg: true,
      ratingCount: true,
      acceptingClients: true,
      acceptConsultations: true,
      verifiedAt: true,
      user: { select: { name: true } },
    },
  })

  if (!profile) return null

  const [credentials, reviews] = await Promise.all([
    db.professionalCredential.findMany({
      where: { lawyerProfileId: profile.id, verificationStatus: VERIFICATION_STATUS.VERIFIED },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        type: true,
        authority: true,
        number: true,
        issuedDate: true,
        expiresAt: true,
      },
    }),
    db.review.findMany({
      where: { lawyerId: profile.userId, status: 'PUBLISHED' },
      orderBy: { createdAt: 'desc' },
      take: 30,
      select: {
        id: true,
        rating: true,
        title: true,
        body: true,
        createdAt: true,
        response: true,
        respondedAt: true,
        client: { select: { name: true } },
      },
    }),
  ])

  return {
    slug: profile.slug,
    name: profile.user.name,
    headline: profile.headline,
    bio: profile.bio,
    education: profile.education,
    website: profile.website,
    yearsExperience: profile.yearsExperience,
    city: profile.city,
    country: profile.country,
    specializations: splitList(profile.specializations),
    languages: splitList(profile.languages),
    fees: {
      consultationFee: profile.consultationFee,
      hourlyRate: profile.hourlyRate,
      feeStructure: profile.feeStructure,
      currency: profile.currency,
    },
    ratingAvg: profile.ratingAvg,
    ratingCount: profile.ratingCount,
    acceptingClients: profile.acceptingClients,
    acceptConsultations: profile.acceptConsultations,
    verifiedAt: profile.verifiedAt,
    userId: profile.userId,
    credentials: credentials.map((credential) => ({
      id: credential.id,
      type: credential.type,
      authority: credential.authority,
      maskedNumber: maskIdentifier(credential.number),
      issuedDate: credential.issuedDate,
      expiresAt: credential.expiresAt,
    })),
    reviews: reviews.map((review) => ({
      id: review.id,
      rating: review.rating,
      title: review.title,
      body: review.body,
      createdAt: review.createdAt,
      response: review.response,
      respondedAt: review.respondedAt,
      clientFirstName: firstNameOf(review.client.name),
    })),
  }
}

// Recomputes ratingAvg and ratingCount on LawyerProfile from PUBLISHED reviews
// only. Called after any review mutation in this module.
export async function recomputeLawyerRating(lawyerId: string): Promise<void> {
  try {
    const aggregate = await db.review.aggregate({
      where: { lawyerId, status: 'PUBLISHED' },
      _avg: { rating: true },
      _count: { _all: true },
    })
    await db.lawyerProfile.updateMany({
      where: { userId: lawyerId },
      data: {
        ratingAvg: aggregate._avg.rating ? Math.round(aggregate._avg.rating * 10) / 10 : 0,
        ratingCount: aggregate._count._all,
      },
    })
  } catch (error) {
    console.error('[rating-recompute-failed]', lawyerId, error)
  }
}

// The engagement schema has no proposer column, so the ENGAGEMENT_CREATE
// audit entry written by POST /api/engagements is the source of truth for
// who raised the proposal. Returns null when no audit entry exists.
export async function findEngagementProposerId(engagementId: string): Promise<string | null> {
  const entry = await db.auditLog.findFirst({
    where: { entity: 'Engagement', entityId: engagementId, action: 'ENGAGEMENT_CREATE' },
    orderBy: { createdAt: 'desc' },
    select: { metadata: true },
  })
  if (!entry?.metadata) return null
  try {
    const parsed = JSON.parse(entry.metadata) as { proposerId?: string }
    return typeof parsed.proposerId === 'string' ? parsed.proposerId : null
  } catch {
    return null
  }
}
