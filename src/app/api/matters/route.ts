// GET  /api/matters    List matters visible to the current user.
// POST /api/matters    Create a matter (clients create their own, lawyers open
//                      one for a client with an accepted consultation or an
//                      active engagement).

import { Prisma } from '@prisma/client'
import { db } from '@/lib/db'
import { ok, fail, withUser, parseBody } from '@/lib/api'
import { getEntitlements, checkQuota } from '@/lib/entitlements'
import { referenceNumber } from '@/lib/ids'
import { MATTER_STATUS, PRIORITY, ROLES } from '@/lib/constants'
import {
  createMatterSchema,
  matterAccessWhere,
  serializeMatter,
  auditMutation,
  recordStatusEvent,
  MATTER_STATUSES,
} from './_lib/matter-shared'

const DEFAULT_PAGE_SIZE = 20
const MAX_PAGE_SIZE = 50

export async function GET(request: Request) {
  return withUser(async (user) => {
    const url = new URL(request.url)
    const statusParam = url.searchParams.get('status')
    const q = url.searchParams.get('q')?.trim() ?? ''
    const page = Math.max(1, Number.parseInt(url.searchParams.get('page') ?? '1', 10) || 1)
    const pageSizeRaw = Number.parseInt(
      url.searchParams.get('pageSize') ?? String(DEFAULT_PAGE_SIZE),
      10
    )
    const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, pageSizeRaw || DEFAULT_PAGE_SIZE))

    const conditions: Prisma.MatterWhereInput[] = [matterAccessWhere(user.id)]

    if (statusParam && statusParam !== 'ALL') {
      if (!(MATTER_STATUSES as readonly string[]).includes(statusParam)) {
        return fail('Unknown status filter', 400, 'VALIDATION_ERROR')
      }
      conditions.push({ status: statusParam })
    } else {
      // The working list hides archived matters unless explicitly requested.
      conditions.push({ status: { not: 'ARCHIVED' } })
    }

    if (q) {
      conditions.push({
        OR: [
          { title: { contains: q } },
          { reference: { contains: q } },
          { opposingParty: { contains: q } },
        ],
      })
    }

    const where: Prisma.MatterWhereInput = { AND: conditions }

    const [total, matters] = await Promise.all([
      db.matter.count({ where }),
      db.matter.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          reference: true,
          title: true,
          status: true,
          priority: true,
          openedAt: true,
          updatedAt: true,
          practiceArea: { select: { name: true } },
          client: { select: { name: true } },
          lawyer: { select: { name: true } },
        },
      }),
    ])

    const ids = matters.map((matter) => matter.id)
    const [hearingGroups, deadlineGroups, taskGroups] =
      ids.length === 0
        ? [[], [], []]
        : await Promise.all([
            db.hearing.groupBy({
              by: ['matterId'],
              where: { matterId: { in: ids } },
              _count: { _all: true },
            }),
            db.deadline.groupBy({
              by: ['matterId'],
              where: { matterId: { in: ids }, status: 'OPEN' },
              _count: { _all: true },
            }),
            db.task.groupBy({
              by: ['matterId'],
              where: { matterId: { in: ids }, status: { in: ['TODO', 'IN_PROGRESS'] } },
              _count: { _all: true },
            }),
          ])

    const hearingMap = new Map(hearingGroups.map((row) => [row.matterId, row._count._all]))
    const deadlineMap = new Map(deadlineGroups.map((row) => [row.matterId, row._count._all]))
    const taskMap = new Map(taskGroups.map((row) => [row.matterId, row._count._all]))

    return ok({
      items: matters.map((matter) => ({
        id: matter.id,
        reference: matter.reference,
        title: matter.title,
        status: matter.status,
        priority: matter.priority,
        openedAt: matter.openedAt.toISOString(),
        updatedAt: matter.updatedAt.toISOString(),
        practiceAreaName: matter.practiceArea?.name ?? null,
        clientName: matter.client?.name ?? null,
        lawyerName: matter.lawyer?.name ?? null,
        hearingCount: hearingMap.get(matter.id) ?? 0,
        openDeadlineCount: deadlineMap.get(matter.id) ?? 0,
        openTaskCount: taskMap.get(matter.id) ?? 0,
      })),
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    })
  })
}

export async function POST(request: Request) {
  return withUser(async (user) => {
    const body = await parseBody(request, createMatterSchema)

    const isLawyerRole = user.role === ROLES.LAWYER || user.role === ROLES.FIRM_ADMIN
    if (user.role === ROLES.ADMIN) {
      return fail('Administrators manage matters from the admin console', 403, 'FORBIDDEN')
    }

    let clientId = user.id
    let lawyerId: string | null = null

    if (isLawyerRole) {
      // Lawyers open matters for clients who already engaged them.
      if (!body.clientUserId) {
        return fail(
          'clientUserId is required when a lawyer opens a matter',
          422,
          'VALIDATION_ERROR'
        )
      }
      if (body.clientUserId === user.id) {
        return fail('A lawyer cannot be the client of their own matter', 422, 'VALIDATION_ERROR')
      }

      const [consultation, engagement] = await Promise.all([
        db.consultation.findFirst({
          where: {
            clientId: body.clientUserId,
            lawyerId: user.id,
            status: { in: ['ACCEPTED', 'COMPLETED'] },
          },
          select: { id: true },
        }),
        db.engagement.findFirst({
          where: {
            clientId: body.clientUserId,
            lawyerId: user.id,
            status: { in: ['ACTIVE', 'ACCEPTED', 'COMPLETED'] },
          },
          select: { id: true },
        }),
      ])

      if (!consultation && !engagement) {
        return fail(
          'This client has no accepted consultation or active engagement with you. A matter can be opened only after the client engages you.',
          403,
          'NO_CLIENT_RELATIONSHIP'
        )
      }

      const clientUser = await db.user.findUnique({
        where: { id: body.clientUserId },
        select: { id: true, name: true },
      })
      if (!clientUser) {
        return fail('Client not found', 422, 'VALIDATION_ERROR')
      }

      clientId = clientUser.id
      lawyerId = user.id
    }

    // Quota is charged to the matter client in every path.
    const entitlements = await getEntitlements(clientId)
    const quota = checkQuota(entitlements, 'matters')
    if (!quota.allowed) {
      return fail(
        quota.reason ?? 'Matter quota exceeded. Upgrade your plan to continue.',
        403,
        'QUOTA_EXCEEDED'
      )
    }

    let practiceAreaId: string | null = null
    if (body.practiceAreaKey) {
      const practiceArea = await db.practiceArea.findUnique({
        where: { key: body.practiceAreaKey },
        select: { id: true },
      })
      if (!practiceArea) {
        return fail('Unknown practice area', 422, 'VALIDATION_ERROR')
      }
      practiceAreaId = practiceArea.id
    }

    // Court identifiers are managed by lawyers, matching the edit permissions.
    const courtName = isLawyerRole ? (body.courtName ?? null) : null
    const courtCaseNumber = isLawyerRole ? (body.courtCaseNumber ?? null) : null

    const matter = await db.matter.create({
      data: {
        reference: referenceNumber(),
        clientId,
        lawyerId,
        title: body.title,
        description: body.description ? body.description : null,
        practiceAreaId,
        jurisdiction: body.jurisdiction ? body.jurisdiction : null,
        opposingParty: body.opposingParty ? body.opposingParty : null,
        courtName,
        courtCaseNumber,
        priority: body.priority ?? PRIORITY.NORMAL,
        status: MATTER_STATUS.INTAKE,
        createdById: user.id,
        // Seed the lead lawyer participant so case management roles are explicit.
        ...(lawyerId
          ? {
              participants: {
                create: [{ userId: lawyerId, role: 'LEAD_LAWYER', addedById: user.id }],
              },
            }
          : {}),
      },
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

    await recordStatusEvent(matter.id, 'Matter created', 'Status set to intake', user.id)

    await auditMutation(request, user, 'MATTER_CREATE', 'Matter', matter.id, {
      reference: matter.reference,
      title: matter.title,
      clientId,
      lawyerId,
      createdByRole: user.role,
    })

    return ok({ matter: serializeMatter(matter) }, 201)
  })
}
