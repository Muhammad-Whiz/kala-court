import {
  LayoutDashboard,
  Briefcase,
  Users,
  CalendarDays,
  FolderLock,
  MessageSquare,
  Scale,
  BrainCircuit,
  BookOpen,
  Receipt,
  Settings,
  ShieldCheck,
  FileText,
  Clock,
  Building2,
  BadgeCheck,
  Database,
  ScrollText,
  Search,
  UserRound,
  Bell,
} from 'lucide-react'
import type { Role } from '@/lib/constants'

export interface NavItem {
  href: string
  label: string
  icon: string
}

// Icon registry: sidebar renders icons by key so navigation config stays serializable.
export const NAV_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  overview: LayoutDashboard,
  matters: Briefcase,
  clients: Users,
  calendar: CalendarDays,
  vault: FolderLock,
  messages: MessageSquare,
  consultations: Scale,
  intelligence: BrainCircuit,
  research: BookOpen,
  billing: Receipt,
  settings: Settings,
  security: ShieldCheck,
  tasks: FileText,
  time: Clock,
  firm: Building2,
  verification: BadgeCheck,
  platform: Database,
  audit: ScrollText,
  lawyers: Search,
  profile: UserRound,
  documents: FileText,
  analytics: Clock,
  bell: Bell,
}

export const CLIENT_NAV: NavItem[] = [
  { href: '/dashboard', label: 'Overview', icon: 'overview' },
  { href: '/dashboard/matters', label: 'My matters', icon: 'matters' },
  { href: '/dashboard/find-lawyer', label: 'Find lawyers', icon: 'lawyers' },
  { href: '/dashboard/documents', label: 'Documents', icon: 'documents' },
  { href: '/dashboard/vault', label: 'Evidence vault', icon: 'vault' },
  { href: '/dashboard/messages', label: 'Messages', icon: 'messages' },
  { href: '/dashboard/calendar', label: 'Calendar', icon: 'calendar' },
  { href: '/dashboard/intelligence', label: 'Kala Intelligence', icon: 'intelligence' },
  { href: '/dashboard/research', label: 'Legal library', icon: 'research' },
  { href: '/dashboard/notifications', label: 'Notifications', icon: 'bell' },
  { href: '/dashboard/billing', label: 'Billing', icon: 'billing' },
  { href: '/dashboard/settings', label: 'Settings', icon: 'settings' },
]

export const LAWYER_NAV: NavItem[] = [
  { href: '/dashboard', label: 'Practice overview', icon: 'overview' },
  { href: '/dashboard/matters', label: 'Matters', icon: 'matters' },
  { href: '/dashboard/clients', label: 'Clients', icon: 'clients' },
  { href: '/dashboard/consultations', label: 'Consultations', icon: 'consultations' },
  { href: '/dashboard/calendar', label: 'Calendar', icon: 'calendar' },
  { href: '/dashboard/tasks', label: 'Tasks', icon: 'tasks' },
  { href: '/dashboard/documents', label: 'Documents', icon: 'documents' },
  { href: '/dashboard/vault', label: 'Evidence review', icon: 'vault' },
  { href: '/dashboard/messages', label: 'Messages', icon: 'messages' },
  { href: '/dashboard/intelligence', label: 'Kala Intelligence', icon: 'intelligence' },
  { href: '/dashboard/research', label: 'Research', icon: 'research' },
  { href: '/dashboard/notifications', label: 'Notifications', icon: 'bell' },
  { href: '/dashboard/billing', label: 'Billing and fees', icon: 'billing' },
  { href: '/dashboard/profile', label: 'Professional profile', icon: 'profile' },
  { href: '/dashboard/settings', label: 'Settings', icon: 'settings' },
]

export const ADMIN_NAV: NavItem[] = [
  { href: '/admin', label: 'Platform overview', icon: 'platform' },
  { href: '/admin/users', label: 'Users', icon: 'clients' },
  { href: '/admin/lawyers', label: 'Lawyers', icon: 'lawyers' },
  { href: '/admin/verification', label: 'Verification', icon: 'verification' },
  { href: '/admin/matters', label: 'Matters', icon: 'matters' },
  { href: '/admin/subscriptions', label: 'Subscriptions', icon: 'billing' },
  { href: '/admin/payments', label: 'Payments', icon: 'receipt' },
  { href: '/admin/audit', label: 'Audit log', icon: 'audit' },
]

export function navForRole(role: Role | string): NavItem[] {
  switch (role) {
    case 'LAWYER':
      return LAWYER_NAV
    case 'ADMIN':
      return ADMIN_NAV
    case 'FIRM_ADMIN':
      return LAWYER_NAV
    case 'INSTITUTION':
      return CLIENT_NAV
    default:
      return CLIENT_NAV
  }
}
