// PATCH /api/appointments/[id]: respond to or edit an appointment I am part of.
// CONFIRMED is reserved for the counterparty (the side that did not create the
// request). CANCELLED and COMPLETED can be set by either party.

import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, withUser, parseBody } from '@/lib/api'
import { audit } from '@/lib/audit'
import { appointmentCreatorId } from '../../conversations/relationship'

const patchSchema = z.object({
  status: z.enum(['CONFIRMED', 'CANCELLED', 'COMPLETED'] as const).optional(),
  notes: z.string().max(2000, 'Notes are too long.').optional().nullable(),
  startAt: z.string().optional(),
  endAt: z.string().optional().nullable(),
  mode: z.enum(['IN_PERSON', 'VIDEO', 'PHONE'] as const).optional(),
})

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  return withUser(async (user) => {
    const appointment = await db.appointment.findUnique({
      where: { id },
      include: {
        client: { select: { id: true, name: true, role: true } },
        lawyer: { select: { id: true, name: true, role: true } },
        matter: { select: { id: true, reference: true } },
      },
    })
    if (!appointment) {
      return fail('Appointment not found.', 404, 'NOT_FOUND')
    }

    const iAmClient = appointment.clientId === user.id
    const iAmLawyer = appointment.lawyerId === user.id
    if (!iAmClient && !iAmLawyer) {
      return fail('You are not part of this appointment.', 403, 'FORBIDDEN')
    }

    const input = await parseBody(request, patchSchema)

    const creatorId = await appointmentCreatorId(id)

    if (input.status === 'CONFIRMED' && creatorId && creatorId === user.id) {
      return fail(
        'Only the counterparty can confirm this appointment.',
        403,
        'FORBIDDEN'
      )
    }

    let startAt: Date | undefined
    if (input.startAt !== undefined) {
      const parsed = new Date(input.startAt)
      if (Number.isNaN(parsed.getTime())) {
        return fail('startAt must be a valid date and time.', 400, 'VALIDATION_ERROR')
      }
      startAt = parsed
    }

    let endAt: Date | null | undefined
    if (input.endAt !== undefined) {
      if (input.endAt === null) {
        endAt = null
      } else {
        const parsed = new Date(input.endAt)
        if (Number.isNaN(parsed.getTime())) {
          return fail('endAt must be a valid date and time.', 400, 'VALIDATION_ERROR')
        }
        endAt = parsed
      }
    }

    const effectiveStart = startAt ?? appointment.startAt
    const effectiveEnd = endAt !== undefined ? endAt : appointment.endAt
    if (effectiveEnd && effectiveEnd.getTime() <= effectiveStart.getTime()) {
      return fail('End time must be after the start time.', 400, 'VALIDATION_ERROR')
    }

    const data: {
      status?: string
      notes?: string | null
      startAt?: Date
      endAt?: Date | null
      mode?: string
    } = {}
    if (input.status !== undefined) data.status = input.status
    if (input.notes !== undefined) data.notes = input.notes
    if (startAt !== undefined) data.startAt = startAt
    if (endAt !== undefined) data.endAt = endAt
    if (input.mode !== undefined) data.mode = input.mode

    const updated = await db.appointment.update({
      where: { id },
      data,
      include: {
        client: { select: { id: true, name: true, role: true } },
        lawyer: { select: { id: true, name: true, role: true } },
        matter: { select: { id: true, reference: true } },
      },
    })

    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'appointment.updated',
      entity: 'Appointment',
      entityId: id,
      metadata: {
        status: updated.status,
        changedFields: Object.keys(data),
      },
    })

    return ok({
      id: updated.id,
      title: updated.title,
      type: updated.type,
      startAt: updated.startAt.toISOString(),
      endAt: updated.endAt?.toISOString() ?? null,
      mode: updated.mode,
      status: updated.status,
      notes: updated.notes,
      matterId: updated.matter?.id ?? null,
      matterReference: updated.matter?.reference ?? null,
      myRole: (iAmClient ? 'CLIENT' : 'LAWYER') as 'CLIENT' | 'LAWYER',
      counterparty: (iAmClient ? updated.lawyer : updated.client) ?? null,
    })
  })
}
