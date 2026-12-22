// Shared server-side helpers for the Kala Matters module.
// Access rule: a user can access a matter when they are the matter client,
// the assigned lawyer, or a MatterParticipant row exists for them.

import { Prisma } from '@prisma/client'
import { z } from 'zod'
import { db } from '@/lib/db'
import { audit } from '@/lib/audit'
import { clientMeta } from '@/lib/api'
import type { MatterDetailView } from '@/components/matters/types'

export const MATTER_STATUSES = [
  'INTAKE',
  'ACTIVE',
  'PENDING',
  'ON_HOLD',
  'HEARING_SCHEDULED',
  'CLOSED',
  'ARCHIVED',
] as const

export const PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT'] as const

export const HEARING_STATUSES = ['SCHEDULED', 'HELD', 'ADJOURNED', 'CANCELLED'] as const

export const DEADLINE_STATUSES = ['OPEN', 'DONE', 'MISSED'] as const

export const DEADLINE_CATEGORIES = ['LIMITATION', 'FILING', 'COURT_ORDERED', 'INTERNAL'] as const

export const PARTICIPANT_ROLES = [
  'CLIENT',
  'LEAD_LAWYER',
  'SUPPORTING_LAWYER',
  'PARALEGAL',
  'OBSERVER',
] as const

// STATUS_CHANGE is excluded on purpose: status events are written by the system.
export const WRITABLE_EVENT_TYPES = [
  'NOTE',
  'FILING',
  'HEARING',
  'DECISION',
  'DOCUMENT',
  'PAYMENT',
  'OTHER',
] as const

export const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'DONE', 'CANCELLED'] as const

// ---------------------------------------------------------------------------
// Access helpers
// ---------------------------------------------------------------------------

export function matterAccessWhere(userId: string): Prisma.MatterWhereInput {
  return {
    OR: [
      { clientId: userId },
      { lawyerId: userId },
      { participants: { some: { userId } } },
    ],
  }
}

export const matterDetailInclude = {
  client: { select: { id: true, name: true, email: true, role: true } },
  lawyer: { select: { id: true, name: true, email: true, role: true } },
  practiceArea: { select: { id: true, key: true, name: true } },
  participants: {
    orderBy: { addedAt: 'asc' as const },
    include: {
      user: { select: { id: true, name: true, email: true, role: true } },
    },
  },
} satisfies Prisma.MatterInclude

export type MatterDetailRecord = Prisma.MatterGetPayload<{
  include: typeof matterDetailInclude
}>

export async function getMatterForUser(
  matterId: string,
  userId: string
): Promise<MatterDetailRecord | null> {
  if (!matterId) return null
  return db.matter.findFirst({
    where: { id: matterId, ...matterAccessWhere(userId) },
    include: matterDetailInclude,
  })
}

export function isMatterClient(matter: MatterDetailRecord, userId: string): boolean {
  return matter.clientId === userId
}

export function isAssignedLawyer(matter: MatterDetailRecord, userId: string): boolean {
  return matter.lawyerId === userId
}

// Lead lawyers steer the matter: the assigned lawyer plus any LEAD_LAWYER participant.
export function isLeadLawyer(matter: MatterDetailRecord, userId: string): boolean {
  return (
    matter.lawyerId === userId ||
    matter.participants.some((p) => p.userId === userId && p.role === 'LEAD_LAWYER')
  )
}

// Case managers (lead lawyer or the owning client) control hearings, deadlines,
// closing and archiving.
export function isCaseManager(matter: MatterDetailRecord, userId: string): boolean {
  return isLeadLawyer(matter, userId) || isMatterClient(matter, userId)
}

// Anyone tied to the matter: client, lawyer, or any participant row.
export function isMatterMember(matter: MatterDetailRecord, userId: string): boolean {
  return (
    matter.clientId === userId ||
    matter.lawyerId === userId ||
    matter.participants.some((p) => p.userId === userId)
  )
}

// Lawyers who may hand work to others: assigned lawyer or lawyer-type participants.
export function canAssignOthers(matter: MatterDetailRecord, userId: string): boolean {
  if (matter.lawyerId === userId) return true
  return matter.participants.some(
    (p) =>
      p.userId === userId &&
      (p.role === 'LEAD_LAWYER' || p.role === 'SUPPORTING_LAWYER')
  )
}

// ---------------------------------------------------------------------------
// Serialization
// ---------------------------------------------------------------------------

export function serializeMatter(matter: MatterDetailRecord): MatterDetailView {
  return {
    id: matter.id,
    reference: matter.reference,
    title: matter.title,
    description: matter.description,
    status: matter.status,
    priority: matter.priority,
    jurisdiction: matter.jurisdiction,
    courtName: matter.courtName,
    courtCaseNumber: matter.courtCaseNumber,
    opposingParty: matter.opposingParty,
    clientId: matter.clientId,
    lawyerId: matter.lawyerId,
    clientName: matter.client?.name ?? null,
    lawyerName: matter.lawyer?.name ?? null,
    practiceAreaKey: matter.practiceArea?.key ?? null,
    practiceAreaName: matter.practiceArea?.name ?? null,
    openedAt: matter.openedAt.toISOString(),
    closedAt: matter.closedAt ? matter.closedAt.toISOString() : null,
    createdAt: matter.createdAt.toISOString(),
    updatedAt: matter.updatedAt.toISOString(),
    participants: matter.participants.map((p) => ({
      id: p.id,
      userId: p.userId,
      role: p.role,
      addedAt: p.addedAt.toISOString(),
      user: {
        id: p.user.id,
        name: p.user.name,
        email: p.user.email,
        role: p.user.role,
      },
    })),
  }
}

type EventWithAuthor = Prisma.CaseEventGetPayload<{
  include: { createdBy: { select: { name: true } } }
}>

export function serializeEvent(event: EventWithAuthor) {
  return {
    id: event.id,
    type: event.type,
    title: event.title,
    description: event.description,
    eventDate: event.eventDate.toISOString(),
    createdAt: event.createdAt.toISOString(),
    createdByName: event.createdBy?.name ?? null,
  }
}

export function serializeHearing(
  hearing: Prisma.HearingGetPayload<Record<string, never>>
) {
  return {
    id: hearing.id,
    title: hearing.title,
    courtName: hearing.courtName,
    judge: hearing.judge,
    hearingDate: hearing.hearingDate.toISOString(),
    status: hearing.status,
    notes: hearing.notes,
    outcome: hearing.outcome,
    createdAt: hearing.createdAt.toISOString(),
    updatedAt: hearing.updatedAt.toISOString(),
  }
}

export function serializeDeadline(
  deadline: Prisma.DeadlineGetPayload<Record<string, never>>
) {
  return {
    id: deadline.id,
    title: deadline.title,
    description: deadline.description,
    dueDate: deadline.dueDate.toISOString(),
    category: deadline.category,
    status: deadline.status,
    reminderDays: deadline.reminderDays,
    completedAt: deadline.completedAt ? deadline.completedAt.toISOString() : null,
    createdAt: deadline.createdAt.toISOString(),
  }
}

type TaskWithRelations = Prisma.TaskGetPayload<{
  include: {
    matter: { select: { id: true; reference: true; title: true } }
    owner: { select: { id: true; name: true } }
    assignee: { select: { id: true; name: true } }
  }
}>

export function serializeTask(task: TaskWithRelations) {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    dueDate: task.dueDate ? task.dueDate.toISOString() : null,
    completedAt: task.completedAt ? task.completedAt.toISOString() : null,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
    ownerId: task.ownerId,
    ownerName: task.owner?.name ?? null,
    assigneeId: task.assigneeId,
    assigneeName: task.assignee?.name ?? null,
    matterId: task.matterId,
    matterReference: task.matter?.reference ?? null,
    matterTitle: task.matter?.title ?? null,
  }
}

// ---------------------------------------------------------------------------
// Audit and case events
// ---------------------------------------------------------------------------

export async function auditMutation(
  request: Request,
  user: { id: string; email: string },
  action: string,
  entity: string,
  entityId: string | undefined,
  metadata?: Record<string, unknown>
): Promise<void> {
  const meta = clientMeta(request)
  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action,
    entity,
    entityId,
    ip: meta.ip,
    userAgent: meta.userAgent,
    metadata,
  })
}

export async function recordStatusEvent(
  matterId: string,
  title: string,
  description: string | null | undefined,
  createdById: string
): Promise<void> {
  await db.caseEvent.create({
    data: {
      matterId,
      type: 'STATUS_CHANGE',
      title,
      description: description ?? null,
      eventDate: new Date(),
      createdById,
    },
  })
}

export function humanizeStatus(status: string): string {
  const spaced = status.replaceAll('_', ' ').toLowerCase()
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------

const dateString = z
  .string()
  .min(4, 'Invalid date')
  .refine((value) => !Number.isNaN(new Date(value).getTime()), {
    message: 'Invalid date',
  })

export const createMatterSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(160, 'Title must be at most 160 characters'),
  description: z.string().max(4000, 'Description must be at most 4000 characters').nullish(),
  practiceAreaKey: z.string().trim().min(1).max(64).nullish(),
  jurisdiction: z.string().trim().max(120).nullish(),
  opposingParty: z.string().trim().max(160).nullish(),
  courtName: z.string().trim().max(160).nullish(),
  courtCaseNumber: z.string().trim().max(80).nullish(),
  priority: z.enum(PRIORITIES).optional(),
  clientUserId: z.string().min(1).optional(),
})

export const updateMatterSchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(160).optional(),
    description: z.string().max(4000).nullish(),
    status: z.enum(MATTER_STATUSES).optional(),
    priority: z.enum(PRIORITIES).optional(),
    jurisdiction: z.string().trim().max(120).nullish(),
    opposingParty: z.string().trim().max(160).nullish(),
    courtName: z.string().trim().max(160).nullish(),
    courtCaseNumber: z.string().trim().max(80).nullish(),
    practiceAreaKey: z.string().trim().min(1).max(64).nullish(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Provide at least one field to update',
  })

export const closeMatterSchema = z.object({
  note: z.string().trim().max(1000).optional(),
})

export const createEventSchema = z.object({
  type: z.enum(WRITABLE_EVENT_TYPES).default('NOTE'),
  title: z.string().trim().min(1, 'Title is required').max(160),
  description: z.string().max(2000).nullish(),
  eventDate: dateString.optional(),
})

export const createHearingSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(160),
  courtName: z.string().trim().max(160).nullish(),
  judge: z.string().trim().max(120).nullish(),
  hearingDate: dateString,
})

export const updateHearingSchema = z
  .object({
    status: z.enum(HEARING_STATUSES).optional(),
    outcome: z.string().trim().max(1000).nullish(),
    notes: z.string().max(2000).nullish(),
    hearingDate: dateString.optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Provide at least one field to update',
  })

export const createDeadlineSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(160),
  description: z.string().max(2000).nullish(),
  dueDate: dateString,
  category: z.enum(DEADLINE_CATEGORIES).default('INTERNAL'),
  reminderDays: z.coerce.number().int().min(0).max(90).default(3),
})

export const updateDeadlineSchema = z
  .object({
    status: z.enum(DEADLINE_STATUSES).optional(),
    dueDate: dateString.optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Provide at least one field to update',
  })

export const createParticipantSchema = z.object({
  userId: z.string().min(1, 'User is required'),
  role: z.enum(PARTICIPANT_ROLES),
})

export const createTaskSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(160),
  description: z.string().max(2000).nullish(),
  matterId: z.string().min(1).optional(),
  dueDate: dateString.nullish(),
  priority: z.enum(PRIORITIES).optional(),
  assigneeId: z.string().min(1).optional(),
})

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(2).max(160).optional(),
    description: z.string().max(2000).nullish(),
    status: z.enum(TASK_STATUSES).optional(),
    dueDate: dateString.nullish(),
    priority: z.enum(PRIORITIES).optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Provide at least one field to update',
  })
