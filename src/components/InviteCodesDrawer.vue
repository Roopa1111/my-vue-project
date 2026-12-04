<!-- src/components/InviteCodesDrawer.vue -->
<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useConsoleStore } from '../composables/useConsoleStore'
import type { InviteCodeRecord, InviteCodeStatus } from '../types/console'

const {
  role,
  groups,
  selectedGroup,
  visibleInviteCodes,
  isInviteDrawerOpen,
  createInviteCode,
  revokeInviteCode,
} = useConsoleStore()

const statusFilter = ref<'All' | InviteCodeStatus>('All')
const copiedId = ref<string | null>(null)

// Create form state
const showCreateForm = ref(false)
const newCode = ref('')
const newGroupId = ref(selectedGroup.value.id)
const newUsageCap = ref(25)
const newExpiresAt = ref('2027-01-31')
const createError = ref('')

// Revoke confirmation modal state
const pendingRevoke = ref<InviteCodeRecord | null>(null)
const revokeReason = ref('')
const revokeError = ref('')

const filteredCodes = computed(() => {
  if (statusFilter.value === 'All') return visibleInviteCodes.value
  return visibleInviteCodes.value.filter((c) => c.status === statusFilter.value)
})

function groupNameFor(groupId: string): string {
  return groups.value.find((g) => g.id === groupId)?.name ?? groupId
}

function openCreate() {
  newCode.value = ''
  newGroupId.value = selectedGroup.value.id
  newUsageCap.value = 25
  newExpiresAt.value = '2027-01-31'
  createError.value = ''
  showCreateForm.value = true
}

function handleCreateSubmit() {
  try {
    createInviteCode({
      code: newCode.value,
      groupId: newGroupId.value,
      usageCap: Number(newUsageCap.value),
      expiresAt: newExpiresAt.value,
    })
    showCreateForm.value = false
    createError.value = ''
  } catch (err) {
    createError.value = err instanceof Error ? err.message : 'Unable to create invite code.'
  }
}

async function copyJoinLink(record: InviteCodeRecord) {
  try {
    await navigator.clipboard.writeText(record.joinUrl)
  } catch {
    // Fallback if clipboard permissions are restricted
  }
  copiedId.value = record.id
  window.setTimeout(() => {
    if (copiedId.value === record.id) copiedId.value = null
  }, 2000)
}

function openRevokeModal(record: InviteCodeRecord) {
  pendingRevoke.value = record
  revokeReason.value = ''
  revokeError.value = ''
}

function confirmRevoke() {
  if (!pendingRevoke.value) return
  try {
    revokeInviteCode(pendingRevoke.value.id, revokeReason.value)
    pendingRevoke.value = null
    revokeReason.value = ''
    revokeError.value = ''
  } catch (err) {
    revokeError.value = err instanceof Error ? err.message : 'Unable to revoke invite code.'
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape' || !isInviteDrawerOpen.value) return
  if (pendingRevoke.value) {
    pendingRevoke.value = null
  } else {
    isInviteDrawerOpen.value = false
  }
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onUnmounted(() => window.removeEventListener('keydown', handleKeydown))
</script>

<template>
  <div
    v-if="isInviteDrawerOpen"
    class="drawer-backdrop"
    role="dialog"
    aria-modal="true"
    aria-label="Invite codes and join links"
    @click.self="isInviteDrawerOpen = false"
  >
    <aside class="drawer-panel">
      <div class="drawer-head">
        <div>
          <span class="kicker">
            {{ role === 'operations_admin' ? 'Platform Invite Registry' : `${selectedGroup.name}` }}
          </span>
          <h2 class="drawer-title font-display">Invite Codes &amp; Join Links</h2>
        </div>
        <button
          type="button"
          class="secondary-btn"
          aria-label="Close invite codes drawer"
          @click="isInviteDrawerOpen = false"
        >
          Close
        </button>
      </div>

      <div class="toolbar-row">
        <div class="filter-pills" role="group" aria-label="Filter invite codes by status">
          <button
            v-for="tab in ['All', 'Active', 'Near Cap', 'Expired', 'Revoked'] as const"
            :key="tab"
            type="button"
            class="pill-btn"
            :class="{ 'is-active': statusFilter === tab }"
            :aria-pressed="statusFilter === tab"
            @click="statusFilter = tab"
          >
            {{ tab }}
          </button>
        </div>

        <button type="button" class="primary-btn" @click="openCreate">New Invite Code</button>
      </div>

      <!-- Create Invite Code Form -->
      <form v-if="showCreateForm" class="create-card" @submit.prevent="handleCreateSubmit">
        <h3 class="create-title font-display">Create Invite Code</h3>

        <div class="form-grid">
          <div class="field-group">
            <label for="inviteCodeInput" class="field-label">Code Label</label>
            <input
              id="inviteCodeInput"
              v-model="newCode"
              type="text"
              class="text-input"
              placeholder="e.g. KAVERI-JAN-27"
            />
          </div>

          <div v-if="role === 'operations_admin'" class="field-group">
            <label for="inviteGroupSelect" class="field-label">Target Group</label>
            <select id="inviteGroupSelect" v-model="newGroupId" class="select-input">
              <option v-for="grp in groups" :key="grp.id" :value="grp.id">
                {{ grp.name }}
              </option>
            </select>
          </div>

          <div class="field-group">
            <label for="inviteCapInput" class="field-label">Usage Cap</label>
            <input
              id="inviteCapInput"
              v-model.number="newUsageCap"
              type="number"
              min="1"
              max="500"
              class="text-input"
            />
          </div>

          <div class="field-group">
            <label for="inviteExpiryInput" class="field-label">Expiry Date</label>
            <input id="inviteExpiryInput" v-model="newExpiresAt" type="date" class="text-input" />
          </div>
        </div>

        <p v-if="createError" class="form-error" role="alert">{{ createError }}</p>

        <div class="form-actions">
          <button type="button" class="secondary-btn" @click="showCreateForm = false">
            Cancel
          </button>
          <button type="submit" class="primary-btn">Create &amp; Generate Link</button>
        </div>
      </form>

      <!-- Invite Codes List -->
      <div class="codes-list">
        <article v-for="item in filteredCodes" :key="item.id" class="code-card">
          <div class="code-top">
            <div>
              <strong class="code-label">{{ item.code }}</strong>
              <p class="code-group">{{ groupNameFor(item.groupId) }}</p>
            </div>
            <span
              class="status-badge"
              :class="{
                'is-active': item.status === 'Active',
                'is-near': item.status === 'Near Cap',
                'is-expired': item.status === 'Expired',
                'is-revoked': item.status === 'Revoked',
              }"
            >
              {{ item.status }}
            </span>
          </div>

          <div class="code-meta tabular-nums">
            <span>Redemptions: {{ item.usedCount }} / {{ item.usageCap }}</span>
            <span>Expires: {{ item.expiresAt }}</span>
          </div>

          <div class="link-box">
            <code class="join-url">{{ item.joinUrl }}</code>
          </div>

          <p v-if="item.revokedReason" class="revoked-note">Revoked: {{ item.revokedReason }}</p>

          <div class="code-actions">
            <button
              type="button"
              class="secondary-btn"
              :disabled="item.status === 'Revoked' || item.status === 'Expired'"
              @click="copyJoinLink(item)"
            >
              {{ copiedId === item.id ? 'Link Copied' : 'Copy Join Link' }}
            </button>

            <button
              v-if="item.status === 'Active' || item.status === 'Near Cap'"
              type="button"
              class="danger-btn"
              @click="openRevokeModal(item)"
            >
              Revoke
            </button>
          </div>
        </article>

        <p v-if="filteredCodes.length === 0" class="empty-note">
          No invite codes match the selected status filter.
        </p>
      </div>
    </aside>

    <!-- Revoke Confirmation Modal -->
    <div
      v-if="pendingRevoke"
      class="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="revokeModalTitle"
      @click.self="pendingRevoke = null"
    >
      <div class="modal-card">
        <h3 id="revokeModalTitle" class="modal-title font-display">
          Revoke {{ pendingRevoke.code }}?
        </h3>
        <p class="modal-copy">
          Revoking this invite code immediately disables its join link for future sign-ups and logs
          an audited entry.
        </p>

        <form class="revoke-form" @submit.prevent="confirmRevoke">
          <label for="revokeReasonInput" class="field-label">Reason for Revocation *</label>
          <input
            id="revokeReasonInput"
            v-model="revokeReason"
            type="text"
            class="text-input"
            placeholder="e.g. Onboarding window closed"
          />
          <p v-if="revokeError" class="form-error" role="alert">{{ revokeError }}</p>

          <div class="form-actions">
            <button type="button" class="secondary-btn" @click="pendingRevoke = null">
              Cancel
            </button>
            <button type="submit" class="danger-btn">Confirm Revoke</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<style scoped>
.drawer-backdrop {
  position: fixed;
  inset: 0;
  z-index: 65;
  background: rgba(17, 19, 23, 0.55);
  display: flex;
  justify-content: flex-end;
}

.drawer-panel {
  width: 100%;
  max-width: 560px;
  height: 100%;
  overflow-y: auto;
  background: var(--bg-surface);
  border-left: 1px solid var(--border-subtle);
  padding: var(--space-5);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.drawer-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
}

.kicker {
  display: block;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--accent-secondary);
}

.drawer-title {
  margin: var(--space-1) 0 0;
  font-size: var(--text-xl);
  font-weight: 500;
}

.toolbar-row {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.filter-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.pill-btn {
  min-height: 36px;
  padding: 0 12px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-strong);
  background: var(--bg-canvas);
  color: var(--text-secondary);
  font-size: var(--text-xs);
  font-weight: 500;
  cursor: pointer;
}

.pill-btn.is-active {
  background: var(--accent-primary);
  color: var(--accent-primary-ink);
  border-color: var(--accent-primary);
}

.create-card {
  background: var(--bg-subtle);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  padding: var(--space-4);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.create-title {
  margin: 0;
  font-size: var(--text-lg);
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-3);
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.field-label {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-muted);
}

.text-input,
.select-input {
  width: 100%;
  min-width: 0;
  min-height: 44px;
  padding: 0 var(--space-3);
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--bg-surface);
  color: var(--text-primary);
  font-size: var(--text-sm);
}

.form-error {
  margin: 0;
  font-size: var(--text-xs);
  color: var(--status-danger-text);
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
}

.codes-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.code-card {
  background: var(--bg-canvas);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  padding: var(--space-4);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.code-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
}

.code-label {
  font-family: var(--font-mono);
  font-size: var(--text-sm);
}

.code-group {
  margin: 2px 0 0;
  font-size: var(--text-xs);
  color: var(--text-secondary);
}

.status-badge {
  padding: 3px 9px;
  border-radius: var(--radius-pill);
  font-family: var(--font-mono);
  font-size: 11px;
  white-space: nowrap;
}

.status-badge.is-active {
  background: var(--status-ok-bg);
  color: var(--status-ok-text);
}

.status-badge.is-near {
  background: var(--status-warn-bg);
  color: var(--status-warn-text);
}

.status-badge.is-expired {
  background: var(--bg-subtle);
  color: var(--text-muted);
}

.status-badge.is-revoked {
  background: var(--status-danger-bg);
  color: var(--status-danger-text);
}

.code-meta {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--space-2);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-secondary);
}

.link-box {
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  overflow-x: auto;
}

.join-url {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--text-secondary);
  white-space: nowrap;
}

.revoked-note {
  margin: 0;
  font-size: var(--text-xs);
  color: var(--status-danger-text);
}

.code-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.primary-btn,
.secondary-btn,
.danger-btn {
  padding: 0 var(--space-4);
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
  font-weight: 500;
  cursor: pointer;
}

.primary-btn {
  border: 1px solid var(--accent-primary);
  background: var(--accent-primary);
  color: var(--accent-primary-ink);
}

.secondary-btn {
  border: 1px solid var(--border-strong);
  background: var(--bg-surface);
  color: var(--text-primary);
}

.secondary-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.danger-btn {
  border: 1px solid var(--status-danger-text);
  background: var(--status-danger-bg);
  color: var(--status-danger-text);
}

.empty-note {
  text-align: center;
  color: var(--text-secondary);
  font-size: var(--text-sm);
  padding: var(--space-6) 0;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 75;
  background: rgba(17, 19, 23, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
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
  margin: 0 0 var(--space-4);
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.revoke-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

@media (min-width: 640px) {
  .form-grid {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
