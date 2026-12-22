// GET  /api/appointments?from=&to=&status=: my appointments (client or lawyer
//      side) in an optional range, with counterparty names and confirm rights.
// POST /api/appointments: request an appointment with a user I share a legal
//      relationship with. Status starts as REQUESTED.

import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, withUser, parseBody } from '@/lib/api'
import { audit } from '@/lib/audit'
import {
  hasLegalRelationship,
  resolvePairRoles,
  matterSharedByBoth,
  appointmentCreatorId,
  RELATIONSHIP_REQUIRED_MESSAGE,
} from '../conversations/relationship'

const APPOINTMENT_STATUSES = ['REQUESTED', 'CONFIRMED', 'COMPLETED', 'CANCELLED']

function parseDateParam(raw: string | null): Date | null | 'invalid' {
  if (!raw) return null
  const date = new Date(raw)
  return Number.isNaN(date.getTime()) ? 'invalid' : date
}

export async function GET(request: Request) {
  return withUser(async (user) => {
    const url = new URL(request.url)
    const from = parseDateParam(url.searchParams.get('from'))
    if (from === 'invalid') {
      return fail('Invalid from parameter. Provide an ISO timestamp.', 400, 'VALIDATION_ERROR')
    }
    const to = parseDateParam(url.searchParams.get('to'))
    if (to === 'invalid') {
      return fail('Invalid to parameter. Provide an ISO timestamp.', 400, 'VALIDATION_ERROR')
    }
    const statusParam = url.searchParams.get('status')
    if (statusParam && !APPOINTMENT_STATUSES.includes(statusParam)) {
      return fail(
        'Invalid status. Use REQUESTED, CONFIRMED, COMPLETED or CANCELLED.',
        400,
        'VALIDATION_ERROR'
      )
    }

    const appointments = await db.appointment.findMany({
      where: {
        OR: [{ clientId: user.id }, { lawyerId: user.id }],
        ...(statusParam ? { status: statusParam } : {}),
        ...(from || to
          ? { startAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } }
          : {}),
      },
      orderBy: { startAt: 'asc' },
      take: 200,
      include: {
        client: { select: { id: true, name: true, role: true } },
        lawyer: { select: { id: true, name: true, role: true } },
        matter: { select: { id: true, reference: true } },
      },
    })

    const creatorIds = await Promise.all(appointments.map((a) => appointmentCreatorId(a.id)))

    const rows = appointments.map((a, index) => {
      const iAmClient = a.clientId === user.id
      const counterparty = iAmClient ? a.lawyer : a.client
      const creatorId = creatorIds[index]
      return {
        id: a.id,
        title: a.title,
        type: a.type,
        startAt: a.startAt.toISOString(),
        endAt: a.endAt?.toISOString() ?? null,
        mode: a.mode,
        status: a.status,
        notes: a.notes,
        matterId: a.matter?.id ?? null,
        matterReference: a.matter?.reference ?? null,
        myRole: (iAmClient ? 'CLIENT' : 'LAWYER') as 'CLIENT' | 'LAWYER',
        counterparty: counterparty
          ? { id: counterparty.id, name: counterparty.name, role: counterparty.role }
          : null,
        // Only the party who did not create the request can confirm it.
        canConfirm: creatorId ? creatorId !== user.id : false,
      }
    })

    return ok({ appointments: rows })
  })
}

const createSchema = z.object({
  title: z.string().min(1, 'Title is required.').max(200, 'Title is too long.'),
  type: z.enum(['CONSULTATION', 'MEETING', 'HEARING_PREP', 'OTHER'] as const),
  startAt: z.string().min(1, 'Start time is required.'),
  endAt: z.string().optional().nullable(),
  mode: z.enum(['IN_PERSON', 'VIDEO', 'PHONE'] as const),
  matterId: z.string().optional().nullable(),
  withUserId: z.string().min(1, 'Pick who this appointment is with.'),
  notes: z.string().max(2000, 'Notes are too long.').optional().nullable(),
})

export async function POST(request: Request) {
  return withUser(async (user) => {
    const input = await parseBody(request, createSchema)

    if (input.withUserId === user.id) {
      return fail('You cannot book an appointment with yourself.', 400, 'SELF_NOT_ALLOWED')
    }

    const other = await db.user.findUnique({
      where: { id: input.withUserId },
      select: { id: true, name: true, role: true },
    })
    if (!other) {
      return fail('That user does not exist.', 404, 'NOT_FOUND')
    }

    const related = await hasLegalRelationship(user.id, other.id)
    if (!related) {
      return fail(RELATIONSHIP_REQUIRED_MESSAGE, 403, 'RELATIONSHIP_REQUIRED')
    }

    const roles = resolvePairRoles(user.role, other.role)
    if (!roles) {
      return fail('Pick a client or lawyer counterparty.', 400, 'ROLE_REQUIRED')
    }

    const startAt = new Date(input.startAt)
    if (Number.isNaN(startAt.getTime())) {
      return fail('startAt must be a valid date and time.', 400, 'VALIDATION_ERROR')
    }
    if (startAt.getTime() <= Date.now()) {
      return fail('Appointment time must be in the future.', 400, 'START_AT_PAST')
    }

    let endAt: Date | null = null
    if (input.endAt) {
      endAt = new Date(input.endAt)
      if (Number.isNaN(endAt.getTime())) {
        return fail('endAt must be a valid date and time.', 400, 'VALIDATION_ERROR')
      }
      if (endAt.getTime() <= startAt.getTime()) {
        return fail('End time must be after the start time.', 400, 'VALIDATION_ERROR')
      }
    }

    let matterId: string | null = null
    if (input.matterId) {
      const shared = await matterSharedByBoth(input.matterId, user.id, other.id)
      if (!shared) {
        return fail('That matter is not shared between you and this user.', 400, 'MATTER_NOT_SHARED')
      }
      matterId = input.matterId
    }

    const appointment = await db.appointment.create({
      data: {
        title: input.title,
        type: input.type,
        startAt,
        endAt,
        mode: input.mode,
        status: 'REQUESTED',
        notes: input.notes ?? null,
        matterId,
        clientId: roles.myParticipantRole === 'CLIENT' ? user.id : other.id,
        lawyerId: roles.myParticipantRole === 'CLIENT' ? other.id : user.id,
      },
      select: { id: true },
    })

    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'appointment.created',
      entity: 'Appointment',
      entityId: appointment.id,
      metadata: {
        withUserId: other.id,
        startAt: startAt.toISOString(),
        matterId,
      },
    })

    return ok({ id: appointment.id, status: 'REQUESTED' }, 201)
  })
}
