// Shared helpers for the legal-relationship rule.
// A conversation or appointment may only involve two users who already share a
// legal relationship: they appear as client and lawyer on a matter together,
// or a Consultation or an Engagement exists between them.
// Imported by the conversations, appointments and calendar API routes.

import type { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const RELATIONSHIP_REQUIRED_MESSAGE =
  'You can only message clients or lawyers you work with. Start with a consultation or engagement.'

/** Users treated as the lawyer side of a client-lawyer pair. */
export const LAWYER_SIDE_ROLES = ['LAWYER', 'FIRM_ADMIN']

export type PairParticipantRole = 'CLIENT' | 'LAWYER'

/**
 * True when the two users share a matter (one is the clientId, the other the
 * lawyerId), or a consultation, or an engagement.
 */
export async function hasLegalRelationship(
  userAId: string,
  userBId: string
): Promise<boolean> {
  if (userAId === userBId) return false

  const pairFilter = {
    OR: [
      { clientId: userAId, lawyerId: userBId },
      { clientId: userBId, lawyerId: userAId },
    ],
  }

  const [matter, consultation, engagement] = await Promise.all([
    db.matter.findFirst({ where: pairFilter, select: { id: true } }),
    db.consultation.findFirst({ where: pairFilter, select: { id: true } }),
    db.engagement.findFirst({ where: pairFilter, select: { id: true } }),
  ])

  return Boolean(matter || consultation || engagement)
}

/**
 * All user ids I share a legal relationship with (clients of my matters when I
 * am the lawyer, lawyers of my matters when I am the client, plus consultation
 * and engagement counterparties). Excludes the caller.
 */
export async function listRelatedUserIds(userId: string): Promise<string[]> {
  const [matters, consultations, engagements] = await Promise.all([
    db.matter.findMany({
      where: { OR: [{ clientId: userId }, { lawyerId: userId }] },
      select: { clientId: true, lawyerId: true },
    }),
    db.consultation.findMany({
      where: { OR: [{ clientId: userId }, { lawyerId: userId }] },
      select: { clientId: true, lawyerId: true },
    }),
    db.engagement.findMany({
      where: { OR: [{ clientId: userId }, { lawyerId: userId }] },
      select: { clientId: true, lawyerId: true },
    }),
  ])

  const ids = new Set<string>()
  for (const row of [...matters, ...consultations, ...engagements]) {
    if (row.clientId && row.clientId !== userId) ids.add(row.clientId)
    if (row.lawyerId && row.lawyerId !== userId) ids.add(row.lawyerId)
  }
  return [...ids]
}

/**
 * Maps two user roles onto CLIENT / LAWYER conversation participant roles.
 * Returns null when both users sit on the same side (two clients or two
 * lawyer-side accounts), because a client-lawyer thread needs one of each.
 */
export function resolvePairRoles(
  myRole: string,
  otherRole: string
): { myParticipantRole: PairParticipantRole; otherParticipantRole: PairParticipantRole } | null {
  const iAmClientSide = myRole === 'CLIENT'
  const iAmLawyerSide = LAWYER_SIDE_ROLES.includes(myRole)
  const otherIsClientSide = otherRole === 'CLIENT'
  const otherIsLawyerSide = LAWYER_SIDE_ROLES.includes(otherRole)

  if (iAmClientSide && otherIsLawyerSide) {
    return { myParticipantRole: 'CLIENT', otherParticipantRole: 'LAWYER' }
  }
  if (iAmLawyerSide && otherIsClientSide) {
    return { myParticipantRole: 'LAWYER', otherParticipantRole: 'CLIENT' }
  }
  return null
}

export interface MembershipRow {
  id: string
  conversationId: string
  userId: string
  role: string
  lastReadAt: Date
}

/** My participant row for a conversation, or null when I am not a member. */
export async function getConversationMembership(
  conversationId: string,
  userId: string
): Promise<MembershipRow | null> {
  const participant = await db.conversationParticipant.findFirst({
    where: { conversationId, userId },
    select: { id: true, conversationId: true, userId: true, role: true, lastReadAt: true },
  })
  return participant
}

export async function conversationExists(conversationId: string): Promise<boolean> {
  const row = await db.conversation.findUnique({
    where: { id: conversationId },
    select: { id: true },
  })
  return Boolean(row)
}

/**
 * Standard 404 / 403 responses for a conversation the caller cannot access.
 * Returns null when the caller is a member and the route should continue.
 */
export async function conversationAccessFailure(
  conversationId: string,
  userId: string,
  fail: (message: string, status?: number, code?: string) => NextResponse
): Promise<NextResponse | null> {
  const membership = await getConversationMembership(conversationId, userId)
  if (membership) return null
  const exists = await conversationExists(conversationId)
  if (!exists) {
    return fail('Conversation not found.', 404, 'NOT_FOUND')
  }
  return fail('You are not a participant in this conversation.', 403, 'FORBIDDEN')
}

/**
 * True when the given matter is shared between the two users (each of them is
 * the clientId or the lawyerId of that matter). Used to validate matter links
 * on conversations and appointments.
 */
export async function matterSharedByBoth(
  matterId: string,
  userAId: string,
  userBId: string
): Promise<boolean> {
  const matter = await db.matter.findUnique({
    where: { id: matterId },
    select: { clientId: true, lawyerId: true },
  })
  if (!matter) return false
  const aOnMatter = matter.clientId === userAId || matter.lawyerId === userAId
  const bOnMatter = matter.clientId === userBId || matter.lawyerId === userBId
  return aOnMatter && bOnMatter
}

/**
 * The actorId of the audit entry that created an appointment, when available.
 * Appointments are always created through the audited API route, so this is
 * reliable for all appointments created inside the platform.
 */
export async function appointmentCreatorId(appointmentId: string): Promise<string | null> {
  const entry = await db.auditLog.findFirst({
    where: {
      entity: 'Appointment',
      entityId: appointmentId,
      action: 'appointment.created',
    },
    orderBy: { createdAt: 'asc' },
    select: { actorId: true },
  })
  return entry?.actorId ?? null
}
