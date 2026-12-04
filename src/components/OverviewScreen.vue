<!-- src/components/OverviewScreen.vue -->
<script setup lang="ts">
import { computed } from 'vue'
import {
  formatNowStamp,
  PRIVACY_MIN_CONTRIBUTORS,
  useConsoleStore,
} from '../composables/useConsoleStore'
import TrendChart12Weeks from './TrendChart12Weeks.vue'

const {
  role,
  members,
  groups,
  selectedGroupId,
  selectedGroup,
  isGroupPrivacyGuarded,
  overviewMetrics,
} = useConsoleStore()

const activeMemberCount = computed(() => members.value.filter((m) => m.status === 'Active').length)

const syncHealthFormatted = computed(() =>
  overviewMetrics.sevenDaySyncHealthPercent === null
    ? 'No data'
    : `${overviewMetrics.sevenDaySyncHealthPercent.toFixed(1)}%`,
)

const frozenWeeklyFormatted = computed(() => {
  const val = selectedGroup.value.frozenWeeklyActiveMinutes
  return val === null ? 'No data' : `${val.toLocaleString('en-US')} min`
})

const frozenMonthlyFormatted = computed(() => {
  const val = selectedGroup.value.frozenMonthlyActiveMinutes
  return val === null ? 'No data' : `${val.toLocaleString('en-US')} min`
})
</script>

<template>
  <!-- OPERATIONS ADMIN OVERVIEW -->
  <div v-if="role === 'operations_admin'" class="overview-stack">
    <section aria-label="Platform key performance indicators">
      <div class="section-head">
        <span class="kicker">Operations Telemetry</span>
        <h2 class="section-title font-display">Platform Overview</h2>
      </div>

      <div class="kpi-grid">
        <article class="kpi-card">
          <span class="kpi-label">Total Members</span>
          <strong class="kpi-value tabular-nums">{{ members.length }}</strong>
          <p class="kpi-note tabular-nums">
            {{ activeMemberCount }} active accounts across all tiers
          </p>
        </article>

        <article class="kpi-card">
          <span class="kpi-label">Active Groups</span>
          <strong class="kpi-value tabular-nums">{{ groups.length }}</strong>
          <p class="kpi-note">Corporate, community, and pilot cohorts</p>
        </article>

        <article class="kpi-card">
          <span class="kpi-label">Open Invite Codes</span>
          <strong class="kpi-value tabular-nums">{{ overviewMetrics.openInviteCodes }}</strong>
          <p class="kpi-note">Active join links within redemption windows</p>
        </article>

        <article class="kpi-card">
          <span class="kpi-label">7-Day Sync Health</span>
          <strong class="kpi-value tabular-nums">{{ syncHealthFormatted }}</strong>
          <p class="kpi-note">Wearable payloads received within 24h</p>
        </article>
      </div>
    </section>

    <div class="ops-lower-grid">
      <TrendChart12Weeks
        title="12-Week Activity Trend"
        subtitle="Platform-wide weekly rolling benchmark across enrolled members"
        :points="overviewMetrics.trend12Weeks"
      />

      <aside class="attention-card" aria-label="Needs attention operational items">
        <div class="attention-header">
          <div>
            <span class="attention-kicker">Operational Queue</span>
            <h3 class="attention-title font-display">Needs Attention</h3>
          </div>
          <span class="attention-count tabular-nums">
            {{ overviewMetrics.attentionItems.length }}
          </span>
        </div>

        <ol class="attention-list">
          <li
            v-for="(item, index) in overviewMetrics.attentionItems"
            :key="item.id"
            class="attention-item"
            :class="`is-${item.severity}`"
          >
            <div class="attention-index tabular-nums" aria-hidden="true">
              {{ String(index + 1).padStart(2, '0') }}
            </div>

            <div class="attention-body">
              <div class="attention-top">
                <span class="attention-cat">
                  <span class="severity-dot" aria-hidden="true"></span>
                  {{ item.category }}
                </span>
                <time class="attention-time tabular-nums">{{
                  formatNowStamp(item.recordedAt)
                }}</time>
              </div>
              <p class="attention-headline">{{ item.title }}</p>
              <p class="attention-detail">{{ item.detail }}</p>
            </div>
          </li>
        </ol>
      </aside>
    </div>
  </div>

  <!-- GROUP ADMIN OVERVIEW -->
  <div v-else class="overview-stack">
    <section class="cohort-toolbar" aria-label="Cohort selection">
      <div>
        <span class="kicker">Group Admin View</span>
        <h2 class="section-title font-display">Cohort Overview</h2>
        <p class="cohort-sub">
          Aggregate figures require at least {{ PRIVACY_MIN_CONTRIBUTORS }} active contributors to
          protect member anonymity.
        </p>
      </div>

      <div class="group-picker">
        <label for="groupSelector" class="picker-label">Selected Group</label>
        <select id="groupSelector" v-model="selectedGroupId" class="picker-select">
          <option v-for="grp in groups" :key="grp.id" :value="grp.id">
            {{ grp.name }} ({{ grp.contributorCount }} contributors)
          </option>
        </select>
      </div>
    </section>

    <!-- Privacy Guard Active (< 5 contributors) -->
    <section
      v-if="isGroupPrivacyGuarded"
      class="privacy-guard-panel"
      role="status"
      aria-live="polite"
    >
      <span class="privacy-badge">Privacy Threshold Active</span>
      <h3 class="privacy-title font-display">
        Group metrics withheld for {{ selectedGroup.name }}
      </h3>
      <p class="privacy-copy tabular-nums">
        This cohort currently has {{ selectedGroup.contributorCount }} active contributors, which is
        below the minimum threshold of {{ PRIVACY_MIN_CONTRIBUTORS }} contributors required for
        aggregate reporting. Weekly totals, monthly totals, and trend charts are withheld rather
        than displayed as zero so individual activity cannot be inferred.
      </p>
    </section>

    <!-- Standard Cohort Metrics (>= 5 contributors) -->
    <template v-else>
      <div class="kpi-grid cohort-kpi-grid">
        <article class="kpi-card">
          <span class="kpi-label">Active Contributors</span>
          <strong class="kpi-value tabular-nums">{{ selectedGroup.contributorCount }}</strong>
          <p class="kpi-note tabular-nums">
            {{ selectedGroup.memberCount }} total assigned members · Threshold met
          </p>
        </article>

        <article class="kpi-card">
          <span class="kpi-label">Frozen Weekly Total</span>
          <strong class="kpi-value tabular-nums">{{ frozenWeeklyFormatted }}</strong>
          <p class="kpi-note">Locked cohort active minutes for completed week</p>
        </article>

        <article class="kpi-card">
          <span class="kpi-label">Frozen Monthly Total</span>
          <strong class="kpi-value tabular-nums">{{ frozenMonthlyFormatted }}</strong>
          <p class="kpi-note">Locked 30-day cohort active minutes</p>
        </article>
      </div>

      <TrendChart12Weeks
        :title="`${selectedGroup.name} — 12-Week Trend`"
        subtitle="Cohort-level participation trend (no individual readings or plan controls exposed)"
        :points="selectedGroup.trend12Weeks"
      />
    </template>
  </div>
</template>

<style scoped>
.overview-stack {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.section-head {
  margin-bottom: var(--space-4);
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
  line-height: 1.25;
}

.kpi-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-4);
}

.kpi-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  padding: var(--space-5);
  box-shadow: var(--shadow-flat);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.kpi-label {
  font-family: var(--font-serif);
  font-size: var(--text-xs);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--accent-secondary);
}

.kpi-value {
  font-size: var(--text-2xl);
  font-weight: 600;
  line-height: 1.15;
  color: var(--text-primary);
}

.kpi-note {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.ops-lower-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-6);
}
/*
.attention-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
  box-shadow: var(--shadow-flat);
}

.attention-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding-bottom: var(--space-3);
  margin-bottom: var(--space-4);
  border-bottom: 1px solid var(--border-subtle);
}

.attention-title {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 500;
}

.attention-count {
  font-family: var(--font-serif);
  font-size: var(--text-xs);
  color: var(--text-muted);
}

.attention-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.attention-item {
  padding: var(--space-4);
  border-radius: var(--radius-md);
  background: var(--bg-subtle);
  border: 1px solid var(--border-subtle);
  border-left: 3px solid var(--accent-secondary);
}

.attention-item.is-critical {
  border-left-color: var(--status-danger-text);
}

.attention-item.is-warning {
  border-left-color: var(--status-warn-text);
}

.attention-top {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--space-2);
  margin-bottom: var(--space-1);
}

.attention-cat {
  font-family: var(--font-serif);
  font-size: var(--text-xs);
  font-weight: 600;
  color: var(--text-primary);
}

.attention-time {
  font-family: var(--font-serif);
  font-size: 11px;
  color: var(--text-muted);
}

.attention-headline {
  margin: 0 0 var(--space-1);
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text-primary);
}

.attention-detail {
  margin: 0;
  font-size: var(--text-xs);
  color: var(--text-secondary);
} */

.attention-card {
  min-width: 0;
  max-width: 100%;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
  box-shadow: var(--shadow-flat);
}

.attention-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-3);
  padding-bottom: var(--space-4);
  border-bottom: 1px solid var(--border-strong);
}

.attention-kicker {
  display: block;
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-muted);
  margin-bottom: 2px;
}

.attention-title {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 500;
  line-height: 1.2;
}

.attention-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 28px;
  padding: 0 8px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-strong);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-weight: 600;
  color: var(--text-primary);
}

.attention-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
}

.attention-item {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: var(--space-3);
  padding: var(--space-4) 0;
  border-bottom: 1px solid var(--border-subtle);
  min-width: 0;
  overflow-wrap: anywhere;
}

.attention-item:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}

.attention-index {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-muted);
  padding-top: 2px;
}

.attention-body {
  min-width: 0;
}

.attention-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  margin-bottom: var(--space-1);
}

.attention-cat {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--text-secondary);
}

.severity-dot {
  width: 6px;
  height: 6px;
  border-radius: var(--radius-pill);
  background: var(--accent-secondary);
  flex-shrink: 0;
}

.attention-item.is-critical .severity-dot {
  background: var(--status-danger-text);
}

.attention-item.is-warning .severity-dot {
  background: var(--status-warn-text);
}

.attention-time {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--text-muted);
}

.attention-headline {
  margin: 0 0 4px;
  font-size: var(--text-sm);
  font-weight: 600;
  line-height: 1.4;
  color: var(--text-primary);
}

.attention-detail {
  margin: 0;
  font-size: var(--text-xs);
  line-height: 1.5;
  color: var(--text-secondary);
}

/* Group Admin Toolbar & Privacy Guard */
.cohort-toolbar {
  min-width: 0;
  max-width: 100%;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
  box-shadow: var(--shadow-flat);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.cohort-sub {
  margin: var(--space-2) 0 0;
  max-width: 60ch;
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.group-picker {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  width: 350px !important;
  max-width: 100%;
  min-width: 0;
}
.picker-label {
  font-family: var(--font-serif);
  font-size: var(--text-xs);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-muted);
}
.picker-select option {
  max-width: 100% !important;
  width: 350px !important;
  font-size: var(--text-sm);
  line-height: 1.3;
  box-sizing: border-box;
}
.picker-select {
  display: block;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  min-height: 44px;
  padding: 0 var(--space-3);
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--bg-canvas);
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  box-sizing: border-box;
}

.privacy-guard-panel {
  background: var(--bg-surface);
  border: 1px solid var(--border-strong);
  border-left: 4px solid var(--accent-secondary);
  border-radius: var(--radius-lg);
  padding: var(--space-6);
  box-shadow: var(--shadow-flat);
}

.privacy-badge {
  display: inline-block;
  padding: 4px 10px;
  border-radius: var(--radius-pill);
  font-family: var(--font-serif);
  font-size: var(--text-xs);
  background: var(--accent-secondary-bg);
  color: var(--accent-secondary);
  margin-bottom: var(--space-3);
}

.privacy-title {
  margin: 0 0 var(--space-2);
  font-size: var(--text-xl);
  font-weight: 500;
}

.privacy-copy {
  margin: 0;
  max-width: 64ch;
  color: var(--text-secondary);
}

@media (min-width: 640px) {
  .kpi-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
@media (max-width: 350px) {
  .picker-select option,
  .picker-select {
    font-size: 0.5rem !important;
  }
}
@media (min-width: 1024px) {
  .kpi-grid {
    grid-template-columns: repeat(4, 1fr);
  }

  .cohort-kpi-grid {
    grid-template-columns: repeat(3, 1fr);
  }

  .ops-lower-grid {
    grid-template-columns: 1.6fr 1fr;
    align-items: start;
  }

  /* .cohort-toolbar {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    padding: var(--space-6);
  } */
  .group-picker {
    width: auto;
    min-width: 280px;
    max-width: 380px;
    flex-shrink: 0;
  }

  .cohort-toolbar {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    padding: var(--space-6);
  }
}
</style>
