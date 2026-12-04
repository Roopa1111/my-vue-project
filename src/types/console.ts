// src/types/console.ts
export type UserRole = 'operations_admin' | 'group_admin'

export type MemberStatus = 'Active' | 'Paused' | 'Deactivated'

export type PlanTier = 'Foundation' | 'Executive' | 'Cohort Plus'

export type GroupCategory = 'Corporate' | 'Community' | 'Pilot'

export type InviteCodeStatus = 'Active' | 'Near Cap' | 'Expired' | 'Revoked'

export interface InviteCodeRecord {
  id: string
  code: string
  groupId: string
  joinUrl: string
  usedCount: number
  usageCap: number
  expiresAt: string
  status: InviteCodeStatus
  createdAt: string
  revokedReason?: string
}
export interface WeeklyTrendPoint {
  weekLabel: string
  startDate: string
  /** Null represents missing/unreported wearable data — never render as 0 */
  avgActiveMinutes: number | null
  avgDailySteps: number | null
}

export interface CohortGroup {
  id: string
  name: string
  category: GroupCategory
  adminName: string
  contributorCount: number
  memberCount: number
  frozenWeeklyActiveMinutes: number | null
  frozenMonthlyActiveMinutes: number | null
  trend12Weeks: WeeklyTrendPoint[]
}

export interface MemberRecord {
  id: string
  fullName: string
  maskedPhone: string
  phoneLast4: string
  joinDate: string
  status: MemberStatus
  planTier: PlanTier
  groupIds: string[]
  deviceSyncStatus: 'Synced' | 'Delayed' | 'Unpaired'
  lastSyncDate: string | null
  recent30DaySteps: number | null
  recent30DayActiveMinutes: number | null
  statusReason?: string
}

export type AuditActionType =
  | 'MEMBER_RECORD_VIEWED'
  | 'MEMBER_STATUS_UPDATED'
  | 'GROUP_MEMBER_ADDED'
  | 'GROUP_MEMBER_REMOVED'
  | 'INVITE_CODE_CREATED'
  | 'INVITE_CODE_REVOKED'

export interface AuditLogEntry {
  id: string
  timestamp: string
  actorRole: UserRole
  actorName: string
  action: AuditActionType
  targetType: 'Member' | 'Group' | 'InviteCode'
  targetId: string
  targetLabel: string
  reason?: string
  audited: true
}

export interface AttentionItem {
  id: string
  severity: 'warning' | 'critical'
  category: 'Invite Cap' | 'Background Job' | 'Sync Refusals'
  title: string
  detail: string
  recordedAt: string
}

export interface PlatformOverviewMetrics {
  totalMembers: number
  activeGroups: number
  openInviteCodes: number
  sevenDaySyncHealthPercent: number | null
  trend12Weeks: WeeklyTrendPoint[]
  attentionItems: AttentionItem[]
}
