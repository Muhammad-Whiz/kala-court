import { ok, withRole, handleApiError } from '@/lib/api'
import { db } from '@/lib/db'
import { MATTER_STATUS } from '@/lib/constants'
import { maskEmail } from '@/components/network/format-helpers'

export const dynamic = 'force-dynamic'

const ACTIVE_MATTER_STATUSES = [
  MATTER_STATUS.INTAKE,
  MATTER_STATUS.ACTIVE,
  MATTER_STATUS.PENDING,
  MATTER_STATUS.ON_HOLD,
  MATTER_STATUS.HEARING_SCHEDULED,
]

// Lawyer CRM. Distinct client users assembled from the lawyer's matters,
// consultations and engagements. Emails are masked at the API boundary.
export async function GET() {
  return withRole(['LAWYER', 'FIRM_ADMIN'], async (user) => {
    try {
      const [matters, consultations, engagements] = await Promise.all([
        db.matter.findMany({
          where: { lawyerId: user.id },
          orderBy: { updatedAt: 'desc' },
          select: {
            clientId: true,
            status: true,
            updatedAt: true,
            client: { select: { name: true, email: true, city: true, country: true } },
          },
        }),
        db.consultation.findMany({
          where: { lawyerId: user.id },
          orderBy: { preferredDate: 'desc' },
          select: {
            clientId: true,
            status: true,
            preferredDate: true,
            createdAt: true,
            client: { select: { name: true, email: true, city: true, country: true } },
          },
        }),
        db.engagement.findMany({
          where: { lawyerId: user.id },
          orderBy: { createdAt: 'desc' },
          select: {
            clientId: true,
            status: true,
            createdAt: true,
            client: { select: { name: true, email: true, city: true, country: true } },
          },
        }),
      ])

      interface ClientRow {
        id: string
        name: string
        maskedEmail: string
        city: string | null
        country: string
        matterCount: number
        activeMatterCount: number
        consultationCount: number
        lastConsultationDate: Date | null
        lastActivityAt: Date | null
        engagementStatus: string
      }

      const byClient = new Map<string, ClientRow>()

      const ensure = (
        clientId: string,
        source: { name: string; email: string; city: string | null; country: string }
      ): ClientRow => {
        let row = byClient.get(clientId)
        if (!row) {
          row = {
            id: clientId,
            name: source.name,
            maskedEmail: maskEmail(source.email),
            city: source.city,
            country: source.country,
            matterCount: 0,
            activeMatterCount: 0,
            consultationCount: 0,
            lastConsultationDate: null,
            lastActivityAt: null,
            engagementStatus: 'NONE',
          }
          byClient.set(clientId, row)
        }
        return row
      }

      for (const matter of matters) {
        const row = ensure(matter.clientId, matter.client)
        row.matterCount += 1
        if (ACTIVE_MATTER_STATUSES.includes(matter.status as (typeof ACTIVE_MATTER_STATUSES)[number])) {
          row.activeMatterCount += 1
        }
        if (!row.lastActivityAt || matter.updatedAt > row.lastActivityAt) {
          row.lastActivityAt = matter.updatedAt
        }
      }

      for (const consultation of consultations) {
        const row = ensure(consultation.clientId, consultation.client)
        row.consultationCount += 1
        if (!row.lastConsultationDate || consultation.preferredDate > row.lastConsultationDate) {
          row.lastConsultationDate = consultation.preferredDate
        }
        if (!row.lastActivityAt || consultation.createdAt > row.lastActivityAt) {
          row.lastActivityAt = consultation.createdAt
        }
      }

      for (const engagement of engagements) {
        const row = ensure(engagement.clientId, engagement.client)
        // Engagements are ordered by createdAt desc, so the first seen per
        // client is the most recent one.
        if (row.engagementStatus === 'NONE') {
          row.engagementStatus = engagement.status
        }
        if (!row.lastActivityAt || engagement.createdAt > row.lastActivityAt) {
          row.lastActivityAt = engagement.createdAt
        }
      }

      const items = Array.from(byClient.values()).sort((a, b) => {
        const aTime = a.lastActivityAt?.getTime() ?? 0
        const bTime = b.lastActivityAt?.getTime() ?? 0
        return bTime - aTime
      })

      return ok({ items })
    } catch (error) {
      return handleApiError(error)
    }
  })
}
