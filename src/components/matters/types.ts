// Shared view types for the Kala Matters module.
// These mirror the JSON returned by the matters, tasks, hearings and deadlines APIs.

export interface UserOption {
  id: string
  name: string
  email: string
  role: string
}

export interface PracticeAreaOption {
  key: string
  name: string
}

export interface ParticipantView {
  id: string
  userId: string
  role: string
  addedAt: string
  user: {
    id: string
    name: string
    email: string
    role: string
  }
}

export interface MatterDetailView {
  id: string
  reference: string
  title: string
  description: string | null
  status: string
  priority: string
  jurisdiction: string | null
  courtName: string | null
  courtCaseNumber: string | null
  opposingParty: string | null
  clientId: string
  lawyerId: string | null
  clientName: string | null
  lawyerName: string | null
  practiceAreaKey: string | null
  practiceAreaName: string | null
  openedAt: string
  closedAt: string | null
  createdAt: string
  updatedAt: string
  participants: ParticipantView[]
}

export interface MatterCounts {
  events: number
  hearings: number
  openDeadlines: number
  openTasks: number
}

export interface MatterListItem {
  id: string
  reference: string
  title: string
  status: string
  priority: string
  openedAt: string
  updatedAt: string
  practiceAreaName: string | null
  clientName: string | null
  lawyerName: string | null
  hearingCount: number
  openDeadlineCount: number
  openTaskCount: number
}

export interface MatterListResponse {
  items: MatterListItem[]
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export interface CaseEventView {
  id: string
  type: string
  title: string
  description: string | null
  eventDate: string
  createdAt: string
  createdByName: string | null
}

export interface HearingView {
  id: string
  title: string
  courtName: string | null
  judge: string | null
  hearingDate: string
  status: string
  notes: string | null
  outcome: string | null
  createdAt: string
  updatedAt: string
}

export interface DeadlineView {
  id: string
  title: string
  description: string | null
  dueDate: string
  category: string
  status: string
  reminderDays: number
  completedAt: string | null
  createdAt: string
}

export interface TaskView {
  id: string
  title: string
  description: string | null
  status: string
  priority: string
  dueDate: string | null
  completedAt: string | null
  createdAt: string
  updatedAt: string
  ownerId: string
  ownerName: string | null
  assigneeId: string | null
  assigneeName: string | null
  matterId: string | null
  matterReference: string | null
  matterTitle: string | null
}

export interface TaskListResponse {
  items: TaskView[]
}
