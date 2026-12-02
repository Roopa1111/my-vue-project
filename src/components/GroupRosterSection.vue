<!-- src/components/GroupRosterSection.vue -->
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useConsoleStore } from '../composables/useConsoleStore';
import type { MemberRecord } from '../types/console';
import { onMounted, onUnmounted } from 'vue';

const {
  groups,
  selectedGroupId,
  selectedGroup,
  groupRosterMembers,
  addMemberToSelectedGroup,
  removeMemberFromSelectedGroup,
} = useConsoleStore();

const inviteOrPhoneInput = ref('');
const addFeedback = ref('');
const pendingRemovalMember = ref<MemberRecord | null>(null);
const pageSize = 6;
const currentPage = ref(1);

function handleRosterKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && pendingRemovalMember.value) {
    pendingRemovalMember.value = null;
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleRosterKeydown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleRosterKeydown);
});
watch(selectedGroupId, () => {
  currentPage.value = 1;
  addFeedback.value = '';
});

const totalPages = computed(() =>
  Math.max(1, Math.ceil(groupRosterMembers.value.length / pageSize)),
);

const paginatedRoster = computed(() => {
  const safePage = Math.min(currentPage.value, totalPages.value);
  const start = (safePage - 1) * pageSize;
  return groupRosterMembers.value.slice(start, start + pageSize);
});

function handleAddMember() {
  const clean = inviteOrPhoneInput.value.trim();
  if (!clean) {
    addFeedback.value = 'Enter a phone reference or invite token to add a member.';
    return;
  }
  addMemberToSelectedGroup(clean);
  inviteOrPhoneInput.value = '';
  addFeedback.value = `Updated roster for ${selectedGroup.value.name}.`;
}

function confirmRemoveMember() {
  if (!pendingRemovalMember.value) return;
  removeMemberFromSelectedGroup(pendingRemovalMember.value.id);
  pendingRemovalMember.value = null;
}
</script>

<template>
  <div class="roster-stack">
    <section class="roster-header-card">
      <div>
        <span class="kicker">Group Admin Roster</span>
        <h2 class="section-title font-display">Cohort Roster</h2>
        <p class="roster-note">
          Displays member name, join date, and active/inactive state only. Individual wearable
          metrics, phone numbers, and plan editing are not available in Group Admin.
        </p>
      </div>

      <div class="group-picker">
        <label for="rosterGroupSelect" class="field-label">Active Cohort</label>
        <select id="rosterGroupSelect" v-model="selectedGroupId" class="select-input">
          <option v-for="grp in groups" :key="grp.id" :value="grp.id">
            {{ grp.name }} ({{ grp.memberCount }} members)
          </option>
        </select>
      </div>
    </section>

    <section class="add-member-card" aria-label="Add member to group">
      <form class="add-form" @submit.prevent="handleAddMember">
        <div class="add-field">
          <label for="addMemberInput" class="field-label">
            Add Member by Phone or Invite Code
          </label>
          <input
            id="addMemberInput"
            v-model="inviteOrPhoneInput"
            type="text"
            class="text-input"
            placeholder="e.g. +91 98765 4821 or INV-COHORT-09"
          />
        </div>
        <button type="submit" class="primary-btn">Add to Group</button>
      </form>
      <p v-if="addFeedback" class="feedback-text" role="status">{{ addFeedback }}</p>
    </section>

    <section class="roster-table-card" aria-label="Scoped group members">
      <div class="table-scroll">
        <table class="roster-table">
          <thead>
            <tr>
              <th>Member Name</th>
              <th>Join Date</th>
              <th>Roster State</th>
              <th>Membership</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="member in paginatedRoster" :key="member.id">
              <td class="member-name">{{ member.fullName }}</td>
              <td class="mono-cell tabular-nums">{{ member.joinDate }}</td>
              <td>
                <span
                  class="state-badge"
                  :class="member.status === 'Active' ? 'is-active' : 'is-inactive'"
                >
                  {{ member.status === 'Active' ? 'Active' : 'Inactive' }}
                </span>
              </td>
              <td>
                <button
                  type="button"
                  class="remove-btn"
                  @click="pendingRemovalMember = member"
                >
                  Remove
                </button>
              </td>
            </tr>
            <tr v-if="paginatedRoster.length === 0">
              <td colspan="4" class="empty-cell">
                No members currently assigned to {{ selectedGroup.name }}.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pagination-bar">
        <span class="pagination-info tabular-nums">
          Page {{ Math.min(currentPage, totalPages) }} of {{ totalPages }} ·
          {{ groupRosterMembers.length }} members in cohort
        </span>
        <div class="pagination-controls">
          <button
            type="button"
            class="page-btn"
            :disabled="currentPage <= 1"
            @click="currentPage = Math.max(1, currentPage - 1)"
          >
            Previous
          </button>
          <button
            type="button"
            class="page-btn"
            :disabled="currentPage >= totalPages"
            @click="currentPage = Math.min(totalPages, currentPage + 1)"
          >
            Next
          </button>
        </div>
      </div>
    </section>

    <!-- Remove Member Confirmation Modal -->
    <div
      v-if="pendingRemovalMember"
      class="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="removeMemberTitle"
      @click.self="pendingRemovalMember = null"
    >
      <div class="modal-card">
        <h3 id="removeMemberTitle" class="modal-title font-display">
          Remove {{ pendingRemovalMember.fullName }}?
        </h3>
        <p class="modal-copy">
          Removing this member from <strong>{{ selectedGroup.name }}</strong> will stop
          group-granted features for this cohort.
        </p>
        <div class="modal-actions">
          <button
            type="button"
            class="secondary-btn"
            @click="pendingRemovalMember = null"
          >
            Keep Member
          </button>
          <button type="button" class="danger-btn" @click="confirmRemoveMember">
            Confirm Removal
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.roster-stack {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.roster-header-card,
.add-member-card,
.roster-table-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
  box-shadow: var(--shadow-flat);
}

.roster-table-card {
  padding: 0;
  overflow: hidden;
}

.kicker {
  display: block;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--accent-secondary);
  margin-bottom: var(--space-1);
}

.section-title {
  margin: 0;
  font-size: var(--text-2xl);
  font-weight: 500;
}

.roster-note {
  margin: var(--space-2) 0 0;
  max-width: 62ch;
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.group-picker,
.add-field {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.field-label {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-muted);
}

.select-input,
.text-input {
  min-height: 44px;
  padding: 0 var(--space-3);
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--bg-canvas);
  color: var(--text-primary);
  font-size: var(--text-sm);
}

.add-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.feedback-text {
  margin: var(--space-3) 0 0;
  font-size: var(--text-xs);
  color: var(--status-ok-text);
}

.table-scroll {
  overflow-x: auto;
}

.roster-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 520px;
}

.roster-table th,
.roster-table td {
  padding: var(--space-3) var(--space-4);
  text-align: left;
  border-bottom: 1px solid var(--border-subtle);
  font-size: var(--text-sm);
}

.roster-table th {
  background: var(--bg-subtle);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
}

.member-name {
  font-weight: 600;
}

.mono-cell {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
}

.state-badge {
  display: inline-block;
  padding: 3px 9px;
  border-radius: var(--radius-pill);
  font-family: var(--font-mono);
  font-size: 11px;
}

.state-badge.is-active {
  background: var(--status-ok-bg);
  color: var(--status-ok-text);
}

.state-badge.is-inactive {
  background: var(--status-warn-bg);
  color: var(--status-warn-text);
}

.remove-btn,
.page-btn,
.primary-btn,
.secondary-btn,
.danger-btn {
  padding: 0 var(--space-4);
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
  font-weight: 500;
  cursor: pointer;
}

.remove-btn {
  min-height: 36px;
  border: 1px solid var(--border-strong);
  background: var(--bg-surface);
  color: var(--text-primary);
}

.empty-cell {
  text-align: center !important;
  color: var(--text-secondary);
  padding: var(--space-6) !important;
}

.pagination-bar {
  padding: var(--space-4) var(--space-5);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  background: var(--bg-canvas);
}

.pagination-info {
  font-size: var(--text-xs);
  color: var(--text-secondary);
}

.pagination-controls {
  display: flex;
  gap: var(--space-2);
}

.page-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.page-btn,
.secondary-btn {
  border: 1px solid var(--border-strong);
  background: var(--bg-surface);
  color: var(--text-primary);
}

.primary-btn {
  border: 1px solid var(--accent-primary);
  background: var(--accent-primary);
  color: var(--accent-primary-ink);
}

.danger-btn {
  border: 1px solid var(--status-danger-text);
  background: var(--status-danger-bg);
  color: var(--status-danger-text);
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: rgba(17, 19, 23, 0.55);
  display: flex;
  justify-content: center;
  align-items: center;
  padding: var(--space-4);
}

.modal-card {
  width: 100%;
  max-width: 440px;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  padding: var(--space-6);
}

.modal-title {
  margin: 0 0 var(--space-2);
  font-size: var(--text-xl);
}

.modal-copy {
  margin: 0 0 var(--space-5);
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
}

@media (min-width: 768px) {
  .roster-header-card {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-6);
    padding: var(--space-6);
  }

  .add-form {
    flex-direction: row;
    align-items: flex-end;
  }

  .add-field {
    flex: 1;
  }
}
</style>