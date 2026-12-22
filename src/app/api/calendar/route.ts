// GET /api/calendar?from=ISO&to=ISO
// Unified event feed for my matters (client or lawyer side) in a range:
// scheduled hearings, requested or confirmed appointments and open deadlines,
// sorted by date ascending. Defaults to the current month.

import { db } from '@/lib/db'
import { ok, fail, withUser } from '@/lib/api'
import { appointmentCreatorId } from '../conversations/relationship'

export type CalendarEventKind = 'hearing' | 'appointment' | 'deadline'

export async function GET(request: Request) {
  return withUser(async (user) => {
    const url = new URL(request.url)
    const now = new Date()

    const fromRaw = url.searchParams.get('from')
    const toRaw = url.searchParams.get('to')

    const defaultFrom = new Date(now.getFullYear(), now.getMonth(), 1)
    const defaultTo = new Date(now.getFullYear(), now.getMonth() + 1, 1)

    let from = defaultFrom
    if (fromRaw) {
      from = new Date(fromRaw)
      if (Number.isNaN(from.getTime())) {
        return fail('Invalid from parameter. Provide an ISO timestamp.', 400, 'VALIDATION_ERROR')
      }
    }
    let to = defaultTo
    if (toRaw) {
      to = new Date(toRaw)
      if (Number.isNaN(to.getTime())) {
        return fail('Invalid to parameter. Provide an ISO timestamp.', 400, 'VALIDATION_ERROR')
      }
    }
    if (to.getTime() < from.getTime()) {
      return fail('The to date must not be before the from date.', 400, 'VALIDATION_ERROR')
    }

    const matterScope = {
      OR: [{ clientId: user.id }, { lawyerId: user.id }],
    }

    const [hearings, appointments, deadlines] = await Promise.all([
      db.hearing.findMany({
        where: {
          status: 'SCHEDULED',
          hearingDate: { gte: from, lt: to },
          matter: matterScope,
        },
        orderBy: { hearingDate: 'asc' },
        include: { matter: { select: { id: true, reference: true } } },
      }),
      db.appointment.findMany({
        where: {
          status: { in: ['REQUESTED', 'CONFIRMED'] },
          startAt: { gte: from, lt: to },
          OR: [{ clientId: user.id }, { lawyerId: user.id }],
        },
        orderBy: { startAt: 'asc' },
        include: {
          client: { select: { id: true, name: true, role: true } },
          lawyer: { select: { id: true, name: true, role: true } },
          matter: { select: { id: true, reference: true } },
        },
      }),
      db.deadline.findMany({
        where: {
          status: 'OPEN',
          dueDate: { gte: from, lt: to },
          matter: matterScope,
        },
        orderBy: { dueDate: 'asc' },
        include: { matter: { select: { id: true, reference: true } } },
      }),
    ])

    const creatorIds = await Promise.all(appointments.map((a) => appointmentCreatorId(a.id)))

    const events: Array<{
      kind: CalendarEventKind
      id: string
      title: string
      date: string
      matterId: string | null
      matterRef: string | null
      status: string
      time?: string
      counterpartyName?: string | null
      canConfirm?: boolean
    }> = []

    for (const h of hearings) {
      events.push({
        kind: 'hearing',
        id: h.id,
        title: h.title,
        date: h.hearingDate.toISOString(),
        matterId: h.matter?.id ?? null,
        matterRef: h.matter?.reference ?? null,
        status: h.status,
      })
    }

    appointments.forEach((a, index) => {
      const iAmClient = a.clientId === user.id
      const counterparty = iAmClient ? a.lawyer : a.client
      const creatorId = creatorIds[index]
      events.push({
        kind: 'appointment',
        id: a.id,
        title: a.title,
        date: a.startAt.toISOString(),
        matterId: a.matter?.id ?? null,
        matterRef: a.matter?.reference ?? null,
        status: a.status,
        time: a.startAt.toISOString(),
        counterpartyName: counterparty?.name ?? null,
        canConfirm: creatorId ? creatorId !== user.id : false,
      })
    })

    for (const d of deadlines) {
      events.push({
        kind: 'deadline',
        id: d.id,
        title: d.title,
        date: d.dueDate.toISOString(),
        matterId: d.matter?.id ?? null,
        matterRef: d.matter?.reference ?? null,
        status: d.status,
      })
    }

    events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

    return ok({ events, from: from.toISOString(), to: to.toISOString() })
  })
}
