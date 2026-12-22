import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, withRole, parseBody } from '@/lib/api'
import { audit } from '@/lib/audit'

const createSchema = z.object({
  matterId: z.string().optional().nullable(),
  description: z.string().min(3).max(300),
  minutes: z.number().int().min(1).max(24 * 60),
  rate: z.number().min(0).max(10_000_000).optional(),
  billable: z.enum(['BILLABLE', 'NON_BILLABLE']).default('BILLABLE'),
  entryDate: z.string().optional(),
})

// GET /api/time: the signed-in lawyer's time entries, newest first.
export async function GET() {
  return withRole(['LAWYER', 'FIRM_ADMIN'], async (user) => {
    const entries = await db.timeEntry.findMany({
      where: { lawyerId: user.id },
      orderBy: { entryDate: 'desc' },
      take: 100,
      include: { matter: { select: { reference: true, title: true } } },
    })
    const totalMinutes = entries.reduce((sum, e) => sum + e.minutes, 0)
    const billableAmount = entries
      .filter((e) => e.billable === 'BILLABLE')
      .reduce((sum, e) => sum + (e.minutes / 60) * e.rate, 0)
    return ok({ entries, totals: { totalMinutes, billableAmount } })
  })
}

// POST /api/time: log time against a matter (lawyer's own matters only).
export async function POST(request: Request) {
  return withRole(['LAWYER', 'FIRM_ADMIN'], async (user) => {
    const body = await parseBody(request, createSchema)

    if (body.matterId) {
      const matter = await db.matter.findUnique({ where: { id: body.matterId } })
      if (!matter) return fail('Matter not found', 404, 'NOT_FOUND')
      if (matter.lawyerId !== user.id) {
        return fail('You can only log time on your own matters', 403, 'FORBIDDEN')
      }
    }

    const profile = await db.lawyerProfile.findUnique({
      where: { userId: user.id },
      select: { hourlyRate: true, currency: true },
    })

    const entry = await db.timeEntry.create({
      data: {
        lawyerId: user.id,
        matterId: body.matterId ?? null,
        description: body.description,
        minutes: body.minutes,
        rate: body.rate ?? profile?.hourlyRate ?? 0,
        currency: profile?.currency ?? 'PKR',
        billable: body.billable,
        entryDate: body.entryDate ? new Date(body.entryDate) : new Date(),
      },
      include: { matter: { select: { reference: true, title: true } } },
    })

    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'time.logged',
      entity: 'TimeEntry',
      entityId: entry.id,
      metadata: { minutes: body.minutes, matterId: body.matterId ?? null },
    })

    return ok({ entry }, 201)
  })
}

const deleteSchema = z.object({ id: z.string() })

// DELETE via POST to keep the client simple; id in body.
export async function DELETE(request: Request) {
  return withRole(['LAWYER', 'FIRM_ADMIN'], async (user) => {
    let json: unknown
    try {
      json = await request.json()
    } catch {
      return fail('Request body must be valid JSON', 400, 'BAD_REQUEST')
    }
    const body = deleteSchema.parse(json)
    const entry = await db.timeEntry.findUnique({ where: { id: body.id } })
    if (!entry) return fail('Entry not found', 404, 'NOT_FOUND')
    if (entry.lawyerId !== user.id) return fail('Not allowed', 403, 'FORBIDDEN')
    await db.timeEntry.delete({ where: { id: body.id } })
    await audit({ actorId: user.id, actorEmail: user.email, action: 'time.deleted', entityId: body.id })
    return ok({ deleted: true })
  })
}
