// src/composables/useConsoleStore.ts
import { computed, ref } from 'vue';
import {
  INITIAL_AUDIT_LOG,
  INITIAL_GROUPS,
  INITIAL_MEMBERS,
  PLATFORM_OVERVIEW_DATA,
} from '../data/mockConsoleData';
import type {
  AuditActionType,
  AuditLogEntry,
  CohortGroup,
  MemberRecord,
  MemberStatus,
  UserRole,
} from '../types/console';

export const PRIVACY_MIN_CONTRIBUTORS = 5;

const FALLBACK_GROUP: CohortGroup = {
  id: 'grp-fallback',
  name: 'Default Cohort',
  category: 'Corporate',
  adminName: 'Cohort Lead',
  contributorCount: 0,
  memberCount: 0,
  frozenWeeklyActiveMinutes: null,
  frozenMonthlyActiveMinutes: null,
  trend12Weeks: [],
};

const role = ref<UserRole>('operations_admin');
const activeScreen = ref<'overview' | 'members'>('overview');
const members = ref<MemberRecord[]>(structuredClone(INITIAL_MEMBERS));
const groups = ref<CohortGroup[]>(structuredClone(INITIAL_GROUPS));
const auditLog = ref<AuditLogEntry[]>(structuredClone(INITIAL_AUDIT_LOG));
const selectedGroupId = ref<string>(INITIAL_GROUPS[0]?.id ?? FALLBACK_GROUP.id);

function formatNowStamp(): string {
  const now = new Date();
  return now.toLocaleString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function useConsoleStore() {
  const selectedGroup = computed<CohortGroup>(() => {
    return (
      groups.value.find((g) => g.id === selectedGroupId.value) ??
      groups.value[0] ??
      FALLBACK_GROUP
    );
  });

  const isGroupPrivacyGuarded = computed<boolean>(() => {
    return selectedGroup.value.contributorCount < PRIVACY_MIN_CONTRIBUTORS;
  });

  const groupRosterMembers = computed<MemberRecord[]>(() => {
    const targetId = selectedGroup.value.id;
    return members.value.filter((m) => m.groupIds.includes(targetId));
  });

  function appendAuditEntry(params: {
    action: AuditActionType;
    targetType: AuditLogEntry['targetType'];
    targetId: string;
    targetLabel: string;
    reason?: string;
  }) {
    const entry: AuditLogEntry = {
      id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: formatNowStamp(),
      actorRole: role.value,
      actorName:
        role.value === 'operations_admin'
          ? 'Rohan Kulkarni (Ops)'
          : selectedGroup.value.adminName,
      action: params.action,
      targetType: params.targetType,
      targetId: params.targetId,
      targetLabel: params.targetLabel,
      reason: params.reason,
      audited: true,
    };
    auditLog.value = [entry, ...auditLog.value];
  }

  function setRole(nextRole: UserRole) {
    role.value = nextRole;
    if (
      nextRole === 'group_admin' &&
      !groups.value.some((g) => g.id === selectedGroupId.value)
    ) {
      selectedGroupId.value = groups.value[0]?.id ?? FALLBACK_GROUP.id;
    }
  }

  function recordMemberInspection(memberId: string) {
    const member = members.value.find((m) => m.id === memberId);
    if (!member || role.value !== 'operations_admin') return;
    appendAuditEntry({
      action: 'MEMBER_RECORD_VIEWED',
      targetType: 'Member',
      targetId: member.id,
      targetLabel: member.fullName,
    });
  }

  function updateMemberStatus(
    memberId: string,
    nextStatus: MemberStatus,
    reason: string,
  ) {
    const trimmed = reason.trim();
    if (!trimmed) {
      throw new Error('A reason is required before updating member status.');
    }

    const currentMember = members.value.find((m) => m.id === memberId);
    if (!currentMember) return;

    const updated: MemberRecord = {
      ...currentMember,
      status: nextStatus,
      statusReason: trimmed,
    };

    members.value = members.value.map((m) => (m.id === memberId ? updated : m));

    appendAuditEntry({
      action: 'MEMBER_STATUS_UPDATED',
      targetType: 'Member',
      targetId: updated.id,
      targetLabel: updated.fullName,
      reason: `${nextStatus}: ${trimmed}`,
    });
  }

  function addMemberToSelectedGroup(phoneOrInvite: string) {
    const clean = phoneOrInvite.trim();
    if (!clean) return;

    const existing = members.value.find(
      (m) =>
        m.maskedPhone.includes(clean) || m.phoneLast4 === clean.slice(-4),
    );

    const group = selectedGroup.value;

    if (existing) {
      if (!existing.groupIds.includes(group.id)) {
        existing.groupIds = [...existing.groupIds, group.id];
      }
      group.memberCount = groupRosterMembers.value.length;
      if (existing.status === 'Active') {
        group.contributorCount += 1;
      }
      appendAuditEntry({
        action: 'GROUP_MEMBER_ADDED',
        targetType: 'Group',
        targetId: group.id,
        targetLabel: `${existing.fullName} -> ${group.name}`,
        reason: `Added via reference ${clean}`,
      });
    } else {
      const last4 = clean.replace(/\D/g, '').slice(-4).padStart(4, '0');
      const newMember: MemberRecord = {
        id: `mem-${Date.now()}`,
        fullName: `Cohort Member (${last4})`,
        maskedPhone: `•••••• ${last4}`,
        phoneLast4: last4,
        joinDate: '2026-12-01',
        status: 'Active',
        planTier: 'Foundation',
        groupIds: [group.id],
        deviceSyncStatus: 'Unpaired',
        lastSyncDate: null,
        recent30DaySteps: null,
        recent30DayActiveMinutes: null,
      };
      members.value = [newMember, ...members.value];
      group.memberCount = groupRosterMembers.value.length;
      group.contributorCount += 1;
      appendAuditEntry({
        action: 'GROUP_MEMBER_ADDED',
        targetType: 'Group',
        targetId: group.id,
        targetLabel: `${newMember.fullName} -> ${group.name}`,
        reason: `Invited via ${clean}`,
      });
    }
  }

  function removeMemberFromSelectedGroup(memberId: string) {
    const group = selectedGroup.value;
    const member = members.value.find((m) => m.id === memberId);
    if (!member) return;

    member.groupIds = member.groupIds.filter((id) => id !== group.id);
    group.memberCount = groupRosterMembers.value.length;
    if (member.status === 'Active' && group.contributorCount > 0) {
      group.contributorCount -= 1;
    }

    appendAuditEntry({
      action: 'GROUP_MEMBER_REMOVED',
      targetType: 'Group',
      targetId: group.id,
      targetLabel: `${member.fullName} removed from ${group.name}`,
      reason: 'Group-granted features removed upon cohort exit',
    });
  }

  return {
    role,
    activeScreen,
    members,
    groups,
    auditLog,
    selectedGroupId,
    selectedGroup,
    isGroupPrivacyGuarded,
    groupRosterMembers,
    overviewMetrics: PLATFORM_OVERVIEW_DATA,
    setRole,
    recordMemberInspection,
    updateMemberStatus,
    addMemberToSelectedGroup,
    removeMemberFromSelectedGroup,
  };
}