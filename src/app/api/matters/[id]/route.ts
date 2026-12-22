// GET   /api/matters/[id]  Full matter detail for users with access.
// PATCH /api/matters/[id]  Edit permitted fields. Lawyers steer everything,
//                          clients edit basics while the matter is in intake
//                          with no lawyer assigned.

import { Prisma } from '@prisma/client'
import { db } from '@/lib/db'
import { ok, fail, withUser, parseBody } from '@/lib/api'
import {
  getMatterForUser,
  updateMatterSchema,
  serializeMatter,
  auditMutation,
  recordStatusEvent,
  isLeadLawyer,
  humanizeStatus,
} from '../_lib/matter-shared'

type RouteContext = { params: Promise<{ id: string }> }

const LAWYER_FIELDS = [
  'title',
  'description',
  'status',
  'priority',
  'jurisdiction',
  'opposingParty',
  'courtName',
  'courtCaseNumber',
  'practiceAreaKey',
]

// Clients in intake can only adjust the basics before a lawyer is assigned.
const CLIENT_INTAKE_FIELDS = ['title', 'description', 'opposingParty']

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params
  return withUser(async (user) => {
    const matter = await getMatterForUser(id, user.id)
    if (!matter) {
      return fail('Matter not found', 404, 'NOT_FOUND')
    }

    const [events, hearings, openDeadlines, openTasks] = await Promise.all([
      db.caseEvent.count({ where: { matterId: matter.id } }),
      db.hearing.count({ where: { matterId: matter.id } }),
      db.deadline.count({ where: { matterId: matter.id, status: 'OPEN' } }),
      db.task.count({
        where: { matterId: matter.id, status: { in: ['TODO', 'IN_PROGRESS'] } },
      }),
    ])

    return ok({
      matter: serializeMatter(matter),
      counts: { events, hearings, openDeadlines, openTasks },
    })
  })
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params
  return withUser(async (user) => {
    const matter = await getMatterForUser(id, user.id)
    if (!matter) {
      return fail('Matter not found', 404, 'NOT_FOUND')
    }

    if (matter.status === 'ARCHIVED') {
      return fail('Archived matters are read-only', 403, 'MATTER_ARCHIVED')
    }

    const lawyerSide = isLeadLawyer(matter, user.id)
    const clientIntake =
      matter.clientId === user.id && matter.status === 'INTAKE' && !matter.lawyerId

    if (!lawyerSide && !clientIntake) {
      return fail('You do not have permission to edit this matter', 403, 'FORBIDDEN')
    }

    const body = await parseBody(request, updateMatterSchema)

    const allowed = lawyerSide ? LAWYER_FIELDS : CLIENT_INTAKE_FIELDS
    const attempted = Object.keys(body)
    const denied = attempted.filter((field) => !allowed.includes(field))
    if (denied.length > 0) {
      return fail(
        `You do not have permission to change: ${denied.join(', ')}`,
        403,
        'FORBIDDEN'
      )
    }

    // Archive stays behind the dedicated archive endpoint.
    if (body.status && body.status !== matter.status && body.status === 'ARCHIVED') {
      return fail('Only closed matters can be archived', 400, 'MATTER_NOT_CLOSED')
    }

    const data: Record<string, unknown> = {}
    if (body.title !== undefined) data.title = body.title
    if (body.description !== undefined) {
      data.description = body.description && body.description.length > 0 ? body.description : null
    }
    if (body.priority !== undefined) data.priority = body.priority
    if (body.jurisdiction !== undefined) {
      data.jurisdiction = body.jurisdiction && body.jurisdiction.length > 0 ? body.jurisdiction : null
    }
    if (body.opposingParty !== undefined) {
      data.opposingParty =
        body.opposingParty && body.opposingParty.length > 0 ? body.opposingParty : null
    }
    if (body.courtName !== undefined) {
      data.courtName = body.courtName && body.courtName.length > 0 ? body.courtName : null
    }
    if (body.courtCaseNumber !== undefined) {
      data.courtCaseNumber =
        body.courtCaseNumber && body.courtCaseNumber.length > 0 ? body.courtCaseNumber : null
    }
    if (body.practiceAreaKey !== undefined) {
      if (body.practiceAreaKey === null || body.practiceAreaKey.length === 0) {
        data.practiceAreaId = null
      } else {
        const practiceArea = await db.practiceArea.findUnique({
          where: { key: body.practiceAreaKey },
          select: { id: true },
        })
        if (!practiceArea) {
          return fail('Unknown practice area', 422, 'VALIDATION_ERROR')
        }
        data.practiceAreaId = practiceArea.id
      }
    }

    let statusChanged = false
    if (body.status !== undefined && body.status !== matter.status) {
      statusChanged = true
      data.status = body.status
      if (body.status === 'CLOSED' && !matter.closedAt) {
        data.closedAt = new Date()
      }
      if (matter.status === 'CLOSED' && body.status !== 'CLOSED') {
        data.closedAt = null
      }
    }

    if (Object.keys(data).length === 0) {
      return ok({ matter: serializeMatter(matter) })
    }

    const updated = await db.matter.update({
      where: { id: matter.id },
      data: data as Prisma.MatterUpdateInput,
      include: {
        client: { select: { id: true, name: true, email: true, role: true } },
        lawyer: { select: { id: true, name: true, email: true, role: true } },
        practiceArea: { select: { id: true, key: true, name: true } },
        participants: {
          orderBy: { addedAt: 'asc' as const },
          include: {
            user: { select: { id: true, name: true, email: true, role: true } },
          },
        },
      },
    })

    if (statusChanged && body.status) {
      await recordStatusEvent(
        matter.id,
        `Status changed from ${humanizeStatus(matter.status)} to ${humanizeStatus(body.status)}`,
        `Updated by ${user.name}`,
        user.id
      )
    }

    await auditMutation(request, user, 'MATTER_UPDATE', 'Matter', matter.id, {
      fields: attempted,
      statusFrom: matter.status,
      statusTo: statusChanged ? body.status : undefined,
    })

    return ok({ matter: serializeMatter(updated) })
  })
}
