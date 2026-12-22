import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { ok, fail, withUser, withRole, parseBody, handleApiError, clientMeta } from '@/lib/api'
import { db } from '@/lib/db'
import { audit } from '@/lib/audit'
import { LANGUAGES, PRACTICE_AREA_KEYS } from '@/lib/constants'

export const dynamic = 'force-dynamic'

// Self profile. Returns the session user plus the role profile.
export async function GET() {
  return withUser(async (user) => {
    try {
      const account = await db.user.findUnique({
        where: { id: user.id },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          status: true,
          phone: true,
          city: true,
          country: true,
        },
      })
      if (!account) return fail('Account not found', 404, 'NOT_FOUND')

      const [clientProfile, lawyerProfile] = await Promise.all([
        user.role === 'CLIENT'
          ? db.clientProfile.findUnique({ where: { userId: user.id } })
          : Promise.resolve(null),
        user.role === 'LAWYER' || user.role === 'FIRM_ADMIN'
          ? db.lawyerProfile.findUnique({ where: { userId: user.id } })
          : Promise.resolve(null),
      ])

      return ok({
        user: account,
        clientProfile,
        lawyerProfile,
      })
    } catch (error) {
      return handleApiError(error)
    }
  })
}

const sharedUserSchema = {
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80).optional(),
  phone: z.string().trim().max(24).optional(),
  city: z.string().trim().max(80).optional(),
  country: z.string().trim().min(1).max(80).optional(),
}

const clientSchema = z.object({
  ...sharedUserSchema,
  nationality: z.string().trim().max(60).optional(),
  secondNationality: z.string().trim().max(60).optional(),
  address: z.string().trim().max(300).optional(),
  emergencyContactName: z.string().trim().max(80).optional(),
  emergencyContactPhone: z.string().trim().max(24).optional(),
})

const availabilitySchema = z.record(
  z.string(),
  z.array(z.tuple([z.string(), z.string()]))
)

const lawyerSchema = z.object({
  ...sharedUserSchema,
  headline: z.string().trim().max(160).optional(),
  bio: z.string().trim().max(4000).optional(),
  specializations: z.array(z.string()).optional(),
  languages: z.array(z.string()).optional(),
  education: z.string().trim().max(300).optional(),
  website: z.string().trim().max(200).optional(),
  consultationFee: z.number().min(0, 'Consultation fee must be zero or positive').optional(),
  hourlyRate: z.number().min(0, 'Hourly rate must be zero or positive').optional(),
  feeStructure: z.enum(['HOURLY', 'FIXED', 'RETAINER', 'PRO_BONO']).optional(),
  acceptConsultations: z.boolean().optional(),
  acceptingClients: z.boolean().optional(),
  availability: availabilitySchema.optional(),
})

function nullIfEmpty(value: string | undefined): string | null | undefined {
  if (value === undefined) return undefined
  return value.length > 0 ? value : null
}

// Slug never changes through this endpoint. Only fields defined per role
// are writable; everything else is rejected by the strict schemas above.
export async function PATCH(request: NextRequest) {
  return withRole(['CLIENT', 'LAWYER', 'FIRM_ADMIN'], async (user) => {
    try {
      const isClient = user.role === 'CLIENT'

      if (isClient) {
        const body = await parseBody(request, clientSchema)
        await db.user.update({
          where: { id: user.id },
          data: {
            ...(body.name !== undefined ? { name: body.name } : {}),
            ...(body.phone !== undefined ? { phone: nullIfEmpty(body.phone) } : {}),
            ...(body.city !== undefined ? { city: nullIfEmpty(body.city) } : {}),
            ...(body.country !== undefined ? { country: body.country } : {}),
          },
        })
        const profileData = {
          ...(body.nationality !== undefined ? { nationality: nullIfEmpty(body.nationality) } : {}),
          ...(body.secondNationality !== undefined
            ? { secondNationality: nullIfEmpty(body.secondNationality) }
            : {}),
          ...(body.address !== undefined ? { address: nullIfEmpty(body.address) } : {}),
          ...(body.emergencyContactName !== undefined
            ? { emergencyContactName: nullIfEmpty(body.emergencyContactName) }
            : {}),
          ...(body.emergencyContactPhone !== undefined
            ? { emergencyContactPhone: nullIfEmpty(body.emergencyContactPhone) }
            : {}),
        }
        const clientProfile = await db.clientProfile.upsert({
          where: { userId: user.id },
          update: profileData,
          create: { userId: user.id, ...profileData },
          select: {
            userId: true,
            nationality: true,
            secondNationality: true,
            address: true,
            emergencyContactName: true,
            emergencyContactPhone: true,
          },
        })
        const meta = clientMeta(request)
        await audit({
          actorId: user.id,
          actorEmail: user.email,
          action: 'PROFILE_UPDATED',
          entity: 'ClientProfile',
          entityId: user.id,
          ip: meta.ip,
          userAgent: meta.userAgent,
        })
        return ok({ role: 'CLIENT', clientProfile })
      }

      const body = await parseBody(request, lawyerSchema)

      if (body.specializations) {
        const invalid = body.specializations.filter(
          (key) => !PRACTICE_AREA_KEYS.includes(key as (typeof PRACTICE_AREA_KEYS)[number])
        )
        if (invalid.length > 0) {
          return fail(
            `Unknown specialization keys: ${invalid.join(', ')}`,
            422,
            'VALIDATION_ERROR'
          )
        }
      }
      if (body.languages) {
        const invalid = body.languages.filter(
          (language) => !LANGUAGES.includes(language as (typeof LANGUAGES)[number])
        )
        if (invalid.length > 0) {
          return fail(`Unknown languages: ${invalid.join(', ')}`, 422, 'VALIDATION_ERROR')
        }
      }

      await db.user.update({
        where: { id: user.id },
        data: {
          ...(body.name !== undefined ? { name: body.name } : {}),
          ...(body.phone !== undefined ? { phone: nullIfEmpty(body.phone) } : {}),
          ...(body.city !== undefined ? { city: nullIfEmpty(body.city) } : {}),
          ...(body.country !== undefined ? { country: body.country } : {}),
        },
      })

      const profileData = {
        ...(body.headline !== undefined ? { headline: nullIfEmpty(body.headline) } : {}),
        ...(body.bio !== undefined ? { bio: nullIfEmpty(body.bio) } : {}),
        ...(body.specializations !== undefined
          ? { specializations: body.specializations.join(',') }
          : {}),
        ...(body.languages !== undefined ? { languages: body.languages.join(',') } : {}),
        ...(body.education !== undefined ? { education: nullIfEmpty(body.education) } : {}),
        ...(body.website !== undefined ? { website: nullIfEmpty(body.website) } : {}),
        ...(body.consultationFee !== undefined ? { consultationFee: body.consultationFee } : {}),
        ...(body.hourlyRate !== undefined ? { hourlyRate: body.hourlyRate } : {}),
        ...(body.feeStructure !== undefined ? { feeStructure: body.feeStructure } : {}),
        ...(body.acceptConsultations !== undefined
          ? { acceptConsultations: body.acceptConsultations }
          : {}),
        ...(body.acceptingClients !== undefined
          ? { acceptingClients: body.acceptingClients }
          : {}),
        ...(body.availability !== undefined
          ? { availability: JSON.stringify(body.availability) }
          : {}),
      }

      const existingProfile = await db.lawyerProfile.findUnique({
        where: { userId: user.id },
        select: { id: true, slug: true },
      })
      if (!existingProfile) {
        return fail('Lawyer profile not found', 404, 'NOT_FOUND')
      }

      const lawyerProfile = await db.lawyerProfile.update({
        where: { id: existingProfile.id },
        data: profileData,
        select: {
          slug: true,
          headline: true,
          bio: true,
          specializations: true,
          languages: true,
          education: true,
          website: true,
          consultationFee: true,
          hourlyRate: true,
          currency: true,
          feeStructure: true,
          acceptConsultations: true,
          acceptingClients: true,
          availability: true,
          verificationStatus: true,
        },
      })

      const meta = clientMeta(request)
      await audit({
        actorId: user.id,
        actorEmail: user.email,
        action: 'PROFILE_UPDATED',
        entity: 'LawyerProfile',
        entityId: existingProfile.id,
        ip: meta.ip,
        userAgent: meta.userAgent,
      })

      return ok({ role: 'LAWYER', lawyerProfile, slug: existingProfile.slug })
    } catch (error) {
      return handleApiError(error)
    }
  })
}
