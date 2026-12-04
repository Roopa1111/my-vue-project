<!-- src/components/OpsMembersSection.vue -->
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { formatNowTimeStamp, formatNowStamp, useConsoleStore } from '../composables/useConsoleStore'
import type { MemberRecord, MemberStatus, PlanTier } from '../types/console'
import { onMounted, onUnmounted } from 'vue'

const { members, groups, auditLog, recordMemberInspection, updateMemberStatus } = useConsoleStore()

const searchQuery = ref('')
const statusFilter = ref<'All' | MemberStatus>('All')
const planFilter = ref<'All' | PlanTier>('All')
const pageSize = 8
const currentPage = ref(1)

const simulateLoading = ref(false)
const simulateError = ref(false)
const activePanel = ref<'directory' | 'audit'>('directory')

const selectedMemberId = ref<string | null>(null)
const statusModalMember = ref<MemberRecord | null>(null)
const nextStatusChoice = ref<MemberStatus>('Paused')
const statusReasonInput = ref('')
const statusFormError = ref('')

const resetFilters = () => {
  searchQuery.value = ''
  statusFilter.value = 'All'
  planFilter.value = 'All'
}

function handleGlobalKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  if (statusModalMember.value) {
    closeStatusModal()
  } else if (selectedMember.value) {
    closeMemberDrawer()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleGlobalKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleGlobalKeydown)
})

watch([searchQuery, statusFilter, planFilter], () => {
  currentPage.value = 1
})

const filteredMembers = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return members.value.filter((m) => {
    const matchesStatus = statusFilter.value === 'All' || m.status === statusFilter.value
    const matchesPlan = planFilter.value === 'All' || m.planTier === planFilter.value
    const matchesQuery =
      !q ||
      m.fullName.toLowerCase().includes(q) ||
      m.phoneLast4.toLowerCase().includes(q) ||
      m.maskedPhone.toLowerCase().includes(q)
    return matchesStatus && matchesPlan && matchesQuery
  })
})

const totalPages = computed(() => Math.max(1, Math.ceil(filteredMembers.value.length / pageSize)))

const paginatedMembers = computed(() => {
  const safePage = Math.min(currentPage.value, totalPages.value)
  const start = (safePage - 1) * pageSize
  return filteredMembers.value.slice(start, start + pageSize)
})

const selectedMember = computed<MemberRecord | null>(() => {
  if (!selectedMemberId.value) return null
  return members.value.find((m) => m.id === selectedMemberId.value) ?? null
})

function groupNamesFor(groupIds: string[]): string {
  if (groupIds.length === 0) return 'No group assigned'
  return groupIds.map((id) => groups.value.find((g) => g.id === id)?.name ?? id).join(', ')
}

function openMemberDrawer(member: MemberRecord) {
  selectedMemberId.value = member.id
  recordMemberInspection(member.id)
}

function closeMemberDrawer() {
  selectedMemberId.value = null
}

function openStatusModal(member: MemberRecord, targetStatus: MemberStatus) {
  statusModalMember.value = member
  nextStatusChoice.value = targetStatus
  statusReasonInput.value = ''
  statusFormError.value = ''
}

function closeStatusModal() {
  statusModalMember.value = null
  statusReasonInput.value = ''
  statusFormError.value = ''
}

function submitStatusUpdate() {
  if (!statusModalMember.value) return
  if (!statusReasonInput.value.trim()) {
    statusFormError.value = 'Please enter a reason before updating account status.'
    return
  }

  try {
    updateMemberStatus(statusModalMember.value.id, nextStatusChoice.value, statusReasonInput.value)
    closeStatusModal()
  } catch (err) {
    statusFormError.value = err instanceof Error ? err.message : 'Unable to update member status.'
  }
}

function formatMetricOrNoData(val: number | null, suffix: string): string {
  return val === null ? 'No data' : `${val.toLocaleString('en-US')} ${suffix}`
}
</script>

<template>
  <div class="ops-members-stack">
    <div class="section-head-row">
      <div class="section-head-copy">
        <span class="kicker">Operations Directory &amp; Governance</span>
        <h2 class="section-title font-display">Members &amp; Audit Trail</h2>
      </div>

      <div class="view-switch" role="tablist" aria-label="Operations view mode">
        <button
          type="button"
          role="tab"
          class="switch-btn"
          :class="{ 'is-active': activePanel === 'directory' }"
          :aria-selected="activePanel === 'directory'"
          @click="activePanel = 'directory'"
        >
          Member Directory ({{ filteredMembers.length }})
        </button>
        <button
          type="button"
          role="tab"
          class="switch-btn"
          :class="{ 'is-active': activePanel === 'audit' }"
          :aria-selected="activePanel === 'audit'"
          @click="activePanel = 'audit'"
        >
          Audit Log ({{ auditLog.length }})
        </button>
      </div>
    </div>

    <!-- MEMBER DIRECTORY VIEW -->
    <template v-if="activePanel === 'directory'">
      <section class="filters-card" aria-label="Search and filter members">
        <div class="filters-grid">
          <div class="field-group">
            <label for="memberSearch" class="field-label">Search Name or Last 4 Digits</label>
            <input
              id="memberSearch"
              v-model="searchQuery"
              type="search"
              class="text-input"
              placeholder="e.g. Aarav or 4821"
            />
          </div>

          <div class="field-group">
            <label for="statusFilter" class="field-label">Account Status</label>
            <select id="statusFilter" v-model="statusFilter" class="select-input">
              <option value="All">All statuses</option>
              <option value="Active">Active</option>
              <option value="Paused">Paused</option>
              <option value="Deactivated">Deactivated</option>
            </select>
          </div>

          <div class="field-group">
            <label for="planFilter" class="field-label">Plan Tier</label>
            <select id="planFilter" v-model="planFilter" class="select-input">
              <option value="All">All plans</option>
              <option value="Foundation">Foundation</option>
              <option value="Cohort Plus">Cohort Plus</option>
              <option value="Executive">Executive</option>
            </select>
          </div>
        </div>

        <div class="state-toggles">
          <label class="toggle-check">
            <input v-model="simulateLoading" type="checkbox" />
            <span>Simulate loading state</span>
          </label>
          <label class="toggle-check">
            <input v-model="simulateError" type="checkbox" />
            <span>Simulate fetch error</span>
          </label>
        </div>
      </section>

      <!-- Simulated Error State -->
      <section v-if="simulateError" class="state-panel is-error" role="alert">
        <h3 class="state-title">Unable to load member directory</h3>
        <p class="state-copy">
          Simulated read failure is active. Disable "Simulate fetch error" or retry to restore the
          paginated member table.
        </p>
        <button type="button" class="secondary-btn" @click="simulateError = false">
          Retry Query
        </button>
      </section>

      <!-- Simulated Loading State -->
      <section v-else-if="simulateLoading" class="state-panel" aria-live="polite">
        <p class="mono-note">Loading member records…</p>
        <div class="skeleton-rows">
          <div v-for="n in 5" :key="n" class="skeleton-line" />
        </div>
      </section>

      <!-- Empty Search State -->
      <section v-else-if="filteredMembers.length === 0" class="state-panel">
        <h3 class="state-title">No matching members found</h3>
        <p class="state-copy">No records match the current search term or status/plan filters.</p>
        <button type="button" class="secondary-btn" @click="resetFilters">Reset Filters</button>
      </section>

      <!-- Paginated Members -->
      <template v-else>
        <div class="table-card">
          <div class="records-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Phone</th>
                  <th>Plan</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="member in paginatedMembers" :key="member.id">
                  <td data-label="Member">
                    <button type="button" class="member-link" @click="openMemberDrawer(member)">
                      {{ member.fullName }}
                    </button>
                  </td>
                  <td data-label="Phone" class="mono-cell tabular-nums">
                    {{ member.maskedPhone }}
                  </td>
                  <td data-label="Plan">{{ member.planTier }}</td>
                  <td data-label="Status">
                    <span
                      class="status-pill"
                      :class="{
                        'is-active': member.status === 'Active',
                        'is-paused': member.status === 'Paused',
                        'is-deactivated': member.status === 'Deactivated',
                      }"
                    >
                      {{ member.status }}
                    </span>
                  </td>
                  <td data-label="Joined" class="mono-cell tabular-nums">
                    {{ formatNowTimeStamp(member.joinDate) }}
                  </td>
                  <td data-label="Actions">
                    <div class="row-actions">
                      <button type="button" class="mini-btn" @click="openMemberDrawer(member)">
                        Inspect
                      </button>
                      <button
                        v-if="member.status !== 'Paused'"
                        type="button"
                        class="mini-btn"
                        @click="openStatusModal(member, 'Paused')"
                      >
                        Pause
                      </button>
                      <button
                        v-if="member.status !== 'Active'"
                        type="button"
                        class="mini-btn"
                        @click="openStatusModal(member, 'Active')"
                      >
                        Resume
                      </button>
                      <button
                        v-if="member.status !== 'Deactivated'"
                        type="button"
                        class="mini-btn is-danger"
                        @click="openStatusModal(member, 'Deactivated')"
                      >
                        Deactivate
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="pagination-bar">
            <span class="pagination-info tabular-nums">
              Page {{ Math.min(currentPage, totalPages) }} of {{ totalPages }} ·
              {{ filteredMembers.length }} members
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
        </div>
      </template>
    </template>

    <!-- AUDIT LOG VIEW -->
    <section v-else class="audit-card" aria-label="Audit log entries">
      <div class="audit-header">
        <div>
          <h3 class="audit-title font-display">Audit Log</h3>
          <p class="audit-sub">
            Every member record inspection and account status transition is recorded with actor and
            reason.
          </p>
        </div>
      </div>

      <div class="records-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Actor</th>
              <th>Action</th>
              <th>Target</th>
              <th>Reason / Context</th>
              <th>Audit Flag</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="entry in auditLog" :key="entry.id">
              <td data-label="Timestamp" class="mono-cell tabular-nums">
                {{ formatNowStamp(entry.timestamp) }}
              </td>
              <td data-label="Actor">{{ entry.actorName }}</td>
              <td data-label="Action" class="mono-cell">{{ entry.action }}</td>
              <td data-label="Target">{{ entry.targetLabel }}</td>
              <td data-label="Reason / Context">
                {{ entry.reason ?? 'Record read in member drawer' }}
              </td>
              <td data-label="Audit Flag">
                <span class="audit-badge">Audited</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- MEMBER DETAIL DRAWER -->
    <div
      v-if="selectedMember"
      class="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      :aria-label="`Member summary for ${selectedMember.fullName}`"
      @click.self="closeMemberDrawer"
    >
      <aside class="drawer-panel">
        <div class="drawer-head">
          <div class="drawer-head-copy">
            <span class="kicker">Non-Clinical Member Summary</span>
            <h3 class="drawer-title font-display">{{ selectedMember.fullName }}</h3>
          </div>
          <button
            type="button"
            class="close-btn"
            aria-label="Close member drawer"
            @click="closeMemberDrawer"
          >
            Close
          </button>
        </div>

        <p class="audit-notice" role="status">
          Audit notice: Opening this member record was logged in the audit trail.
        </p>

        <dl class="detail-list">
          <div class="detail-row">
            <dt>Status</dt>
            <dd>{{ selectedMember.status }}</dd>
          </div>
          <div class="detail-row">
            <dt>Plan Tier</dt>
            <dd>{{ selectedMember.planTier }}</dd>
          </div>
          <div class="detail-row">
            <dt>Masked Phone</dt>
            <dd class="mono-cell tabular-nums">{{ selectedMember.maskedPhone }}</dd>
          </div>
          <div class="detail-row">
            <dt>Joined</dt>
            <dd class="mono-cell tabular-nums">
              {{ formatNowTimeStamp(selectedMember.joinDate) }}
            </dd>
          </div>
          <div class="detail-row">
            <dt>Groups</dt>
            <dd>{{ groupNamesFor(selectedMember.groupIds) }}</dd>
          </div>
          <div class="detail-row">
            <dt>Device Sync</dt>
            <dd class="tabular-nums">
              {{ selectedMember.deviceSyncStatus }}
              <span class="muted-inline">
                ({{
                  selectedMember.lastSyncDate
                    ? formatNowTimeStamp(selectedMember.lastSyncDate)
                    : 'No sync date'
                }})
              </span>
            </dd>
          </div>
          <!-- <div class="detail-row">
            <dt>Device Sync</dt>
            <dd class="tabular-nums">
              {{ selectedMember.deviceSyncStatus }}
              <span class="muted-inline">
                ({{ selectedMember.lastSyncDate ? formatNowStamp(selectedMember.lastSyncDate) : 'No sync date' }})
              </span>
            </dd>
          </div> -->
          <div class="detail-row">
            <dt>30-Day Steps</dt>
            <dd class="tabular-nums">
              {{ formatMetricOrNoData(selectedMember.recent30DaySteps, 'steps') }}
            </dd>
          </div>
          <div class="detail-row">
            <dt>30-Day Active Time</dt>
            <dd class="tabular-nums">
              {{ formatMetricOrNoData(selectedMember.recent30DayActiveMinutes, 'min') }}
            </dd>
          </div>
          <div v-if="selectedMember.statusReason" class="detail-row">
            <dt>Last Status Note</dt>
            <dd>{{ selectedMember.statusReason }}</dd>
          </div>
        </dl>

        <div class="drawer-footer">
          <button
            v-if="selectedMember.status !== 'Paused'"
            type="button"
            class="secondary-btn"
            @click="openStatusModal(selectedMember, 'Paused')"
          >
            Pause Account
          </button>
          <button
            v-if="selectedMember.status !== 'Active'"
            type="button"
            class="secondary-btn"
            @click="openStatusModal(selectedMember, 'Active')"
          >
            Resume Account
          </button>
          <button
            v-if="selectedMember.status !== 'Deactivated'"
            type="button"
            class="danger-btn"
            @click="openStatusModal(selectedMember, 'Deactivated')"
          >
            Deactivate Account
          </button>
        </div>
      </aside>
    </div>

    <!-- STATUS CONFIRMATION MODAL -->
    <div
      v-if="statusModalMember"
      class="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="statusModalTitle"
      @click.self="closeStatusModal"
    >
      <div class="modal-card">
        <h3 id="statusModalTitle" class="modal-title font-display">
          Confirm {{ nextStatusChoice }} — {{ statusModalMember.fullName }}
        </h3>
        <p class="modal-copy">
          Changing account status to <strong>{{ nextStatusChoice }}</strong> will immediately update
          access and append an audited record to the log.
        </p>

        <form @submit.prevent="submitStatusUpdate" class="modal-form">
          <label for="statusReason" class="field-label">
            Mandatory Reason <span aria-hidden="true">*</span>
          </label>
          <textarea
            id="statusReason"
            v-model="statusReasonInput"
            rows="3"
            class="textarea-input"
            placeholder="Document operational or member request reason..."
          />
          <p v-if="statusFormError" class="form-error" role="alert">
            {{ statusFormError }}
          </p>

          <div class="modal-actions">
            <button type="button" class="secondary-btn" @click="closeStatusModal">Cancel</button>
            <button type="submit" class="primary-btn">Confirm {{ nextStatusChoice }}</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ops-members-stack {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  min-width: 0;
  max-width: 100%;
  width: 100%;
}

.section-head-row {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  min-width: 0;
}

.section-head-copy,
.drawer-head-copy {
  min-width: 0;
}

.kicker {
  display: block;
  font-family: var(--font-serif);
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
  overflow-wrap: anywhere;
}

.view-switch {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  max-width: 100%;
}

.switch-btn {
  min-height: 40px;
  padding: 0 var(--space-4);
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-strong);
  background: var(--bg-surface);
  color: var(--text-secondary);
  font-size: var(--text-sm);
  font-weight: 500;
  cursor: pointer;
  max-width: 100%;
}

.switch-btn.is-active {
  background: var(--accent-primary);
  color: var(--accent-primary-ink);
  border-color: var(--accent-primary);
}

.filters-card,
.table-card,
.audit-card,
.state-panel {
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  padding: var(--space-4);
  box-shadow: var(--shadow-flat);
  min-width: 0;
  max-width: 100%;
}

.filters-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.field-label {
  font-family: var(--font-serif);
  font-size: var(--text-xs);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--accent-secondary);
}

.text-input,
.select-input,
.textarea-input {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  min-height: 44px;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--bg-canvas);
  color: var(--text-primary);
  font-size: var(--text-sm);
  box-sizing: border-box;
}

.textarea-input {
  min-height: 84px;
  resize: vertical;
}

.state-toggles {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-4);
  margin-top: var(--space-4);
  padding-top: var(--space-3);
  border-top: 1px solid var(--border-subtle);
}

.toggle-check {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-xs);
  color: var(--text-secondary);
  cursor: pointer;
}

.table-card,
.audit-card {
  padding: 0;
  overflow: hidden;
}

.audit-header {
  padding: var(--space-4);
  border-bottom: 1px solid var(--border-subtle);
}

.audit-title {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 500;
}

.audit-sub {
  margin: var(--space-1) 0 0;
  font-size: var(--text-sm);
  color: var(--text-secondary);
  overflow-wrap: anywhere;
}

.records-wrap {
  width: 100%;
  max-width: 100%;
  min-width: 0;
}

.data-table {
  width: 100%;
  max-width: 100%;
  border-collapse: collapse;
}

/* Mobile stacked record layout: no horizontal scroll */
@media (max-width: 767px) {
  .data-table thead {
    display: none;
  }

  .data-table,
  .data-table tbody,
  .data-table tr,
  .data-table td {
    display: block;
    width: 100%;
    max-width: 100%;
    box-sizing: border-box;
  }

  .data-table tr {
    padding: var(--space-3) var(--space-4);
    border-color: var(--text-primary) !important;
    border-bottom: 1px solid var(--border-subtle);
  }

  .data-table tr:last-child {
    border-bottom: 0;
  }

  .data-table td {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-3);
    padding: 6px 0;
    border-bottom: 0;
    font-size: var(--text-xs);
    text-align: right;
    overflow-wrap: anywhere;
  }

  .data-table td::before {
    content: attr(data-label);
    flex: 0 0 auto;
    font-family: var(--font-serif);
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--text-muted);
    text-align: left;
  }

  .data-table td[data-label='Actions'] {
    flex-direction: column;
    align-items: stretch;
    text-align: left;
    padding-top: var(--space-2);
  }

  .data-table td[data-label='Actions']::before {
    margin-bottom: 2px;
  }
}

.data-table th,
.data-table td {
  padding: var(--space-3);
  text-align: left;
  border-bottom: 1px solid var(--border-subtle);
  font-size: var(--text-sm);
  overflow-wrap: anywhere;
}

.data-table th {
  background: var(--bg-subtle);
  font-family: var(--font-serif);
  font-size: var(--text-xs);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
}

.mono-cell {
  font-family: var(--font-serif);
  font-size: var(--text-xs);
}

.member-link {
  min-height: auto;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--text-primary);
  font-weight: 600;
  text-align: inherit;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
  overflow-wrap: anywhere;
}

.status-pill,
.audit-badge {
  display: inline-block;
  padding: 3px 9px;
  border-radius: var(--radius-pill);
  font-family: var(--font-serif);
  font-size: 11px;
  white-space: nowrap;
}

.status-pill.is-active,
.audit-badge {
  background: var(--status-ok-bg);
  color: var(--status-ok-text);
}

.status-pill.is-paused {
  background: var(--status-warn-bg);
  color: var(--status-warn-text);
}

.status-pill.is-deactivated {
  background: var(--status-danger-bg);
  color: var(--status-danger-text);
}

.row-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.mini-btn {
  min-height: 34px;
  padding: 0 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--bg-surface);
  color: var(--text-primary);
  font-size: var(--text-xs);
  font-weight: 500;
  cursor: pointer;
}

.mini-btn.is-danger {
  border-color: var(--status-danger-text);
  color: var(--status-danger-text);
}

.pagination-bar {
  padding: var(--space-4);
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
  flex-wrap: wrap;
  gap: var(--space-2);
}

.page-btn,
.secondary-btn,
.primary-btn,
.danger-btn,
.close-btn {
  min-height: 38px;
  padding: 0 var(--space-4);
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
  font-weight: 500;
  cursor: pointer;
}

.page-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.page-btn,
.secondary-btn,
.close-btn {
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

.state-panel.is-error {
  border-left: 4px solid var(--status-danger-text);
}

.state-title {
  margin: 0 0 var(--space-2);
  font-size: var(--text-lg);
}

.state-copy {
  margin: 0 0 var(--space-4);
  color: var(--text-secondary);
  font-size: var(--text-sm);
}

.skeleton-rows {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin-top: var(--space-3);
}

.skeleton-line {
  height: 36px;
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
}

/* Drawer & Modal */
.drawer-backdrop,
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: rgba(17, 19, 23, 0.55);
  display: flex;
  justify-content: flex-end;
  overflow-x: hidden;
}

.modal-backdrop {
  justify-content: center;
  align-items: center;
  padding: var(--space-4);
}

.drawer-panel {
  width: 100%;
  max-width: 460px;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  background: var(--bg-surface);
  border-left: 1px solid var(--border-subtle);
  padding: var(--space-5);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  box-sizing: border-box;
}

.drawer-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
  min-width: 0;
}

.drawer-title {
  margin: 0;
  font-size: var(--text-xl);
  overflow-wrap: anywhere;
}

.audit-notice {
  margin: 0;
  padding: var(--space-3);
  border-radius: var(--radius-sm);
  background: var(--accent-secondary-bg);
  color: var(--text-primary);
  font-size: var(--text-xs);
  overflow-wrap: anywhere;
}

.detail-list {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  min-width: 0;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  gap: var(--space-3);
  padding-bottom: var(--space-2);
  border-bottom: 1px solid var(--border-subtle);
  font-size: var(--text-sm);
  min-width: 0;
}

.detail-row dt {
  flex: 0 0 auto;
  color: var(--text-muted);
}

.detail-row dd {
  margin: 0;
  text-align: right;
  font-weight: 500;
  min-width: 0;
  overflow-wrap: anywhere;
}

.muted-inline {
  color: var(--text-muted);
  font-size: var(--text-xs);
}

.drawer-footer {
  margin-top: auto;
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.modal-card {
  width: 100%;
  max-width: 460px;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
  box-shadow: var(--shadow-flat);
  box-sizing: border-box;
}

.modal-title {
  margin: 0 0 var(--space-2);
  font-size: var(--text-xl);
  overflow-wrap: anywhere;
}

.modal-copy {
  margin: 0 0 var(--space-4);
  font-size: var(--text-sm);
  color: var(--text-secondary);
  overflow-wrap: anywhere;
}

.modal-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.form-error {
  margin: 0;
  font-size: var(--text-xs);
  color: var(--status-danger-text);
}

.modal-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--space-2);
  margin-top: var(--space-2);
}

@media (min-width: 768px) {
  .filters-card,
  .state-panel,
  .drawer-panel,
  .modal-card {
    padding: var(--space-6);
  }

  .audit-header,
  .pagination-bar {
    padding: var(--space-4) var(--space-5);
  }

  .data-table th,
  .data-table td {
    padding: var(--space-3) var(--space-4);
  }

  .section-head-row {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }

  .filters-grid {
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr);
  }
}
</style>
