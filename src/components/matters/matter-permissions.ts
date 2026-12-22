// Client-safe permission helpers for the matters UI.
// These mirror the server-side rules enforced in the API routes.

import type { MatterDetailView } from './types'

// The assigned lawyer or a LEAD_LAWYER participant steers the matter.
export function isLeadLawyerOn(matter: MatterDetailView, userId: string): boolean {
  return (
    matter.lawyerId === userId ||
    matter.participants.some((p) => p.userId === userId && p.role === 'LEAD_LAWYER')
  )
}

export function isOwningClient(matter: MatterDetailView, userId: string): boolean {
  return matter.clientId === userId
}

// Full edit rights: status, priority, court fields, jurisdiction, practice area.
export function canEditFull(matter: MatterDetailView, userId: string): boolean {
  return isLeadLawyerOn(matter, userId)
}

// Clients may edit the basics only while the matter is in intake and no lawyer
// has been assigned yet.
export function canEditIntakeFields(matter: MatterDetailView, userId: string): boolean {
  return isOwningClient(matter, userId) && matter.status === 'INTAKE' && !matter.lawyerId
}

export function canEditAnything(matter: MatterDetailView, userId: string): boolean {
  return canEditFull(matter, userId) || canEditIntakeFields(matter, userId)
}

export function canManageCase(matter: MatterDetailView, userId: string): boolean {
  return isLeadLawyerOn(matter, userId) || isOwningClient(matter, userId)
}

export function canCloseMatter(matter: MatterDetailView, userId: string): boolean {
  if (matter.status === 'CLOSED' || matter.status === 'ARCHIVED') return false
  return canManageCase(matter, userId)
}

export function canArchiveMatter(matter: MatterDetailView, userId: string): boolean {
  return matter.status === 'CLOSED' && canManageCase(matter, userId)
}

export function canManageParticipants(matter: MatterDetailView, userId: string): boolean {
  return isLeadLawyerOn(matter, userId)
}

// Lawyers who may hand tasks to others: assigned lawyer or lawyer-type participants.
export function canAssignOthersOn(matter: MatterDetailView, userId: string): boolean {
  if (matter.lawyerId === userId) return true
  return matter.participants.some(
    (p) =>
      p.userId === userId &&
      (p.role === 'LEAD_LAWYER' || p.role === 'SUPPORTING_LAWYER')
  )
}

export function isMatterArchived(matter: MatterDetailView): boolean {
  return matter.status === 'ARCHIVED'
}
