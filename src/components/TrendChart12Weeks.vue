<!-- src/components/TrendChart12Weeks.vue -->
<script setup lang="ts">
import { computed, ref } from 'vue';
import type { WeeklyTrendPoint } from '../types/console';

const props = defineProps<{
  title: string;
  subtitle: string;
  points: WeeklyTrendPoint[];
}>();

type SeriesMode = 'minutes' | 'steps';
const seriesMode = ref<SeriesMode>('minutes');

const metricLabel = computed(() =>
  seriesMode.value === 'minutes' ? 'Avg Active Minutes / Week' : 'Avg Daily Steps',
);

const unitLabel = computed(() => (seriesMode.value === 'minutes' ? 'min' : 'steps'));

const maxValue = computed(() => {
  const values = props.points
    .map((p) => (seriesMode.value === 'minutes' ? p.avgActiveMinutes : p.avgDailySteps))
    .filter((v): v is number => v !== null);
  return values.length > 0 ? Math.max(...values) : 1;
});

function getValue(point: WeeklyTrendPoint): number | null {
  return seriesMode.value === 'minutes' ? point.avgActiveMinutes : point.avgDailySteps;
}

function getBarHeightPercent(point: WeeklyTrendPoint): number {
  const val = getValue(point);
  if (val === null) return 0;
  return Math.max(8, Math.round((val / maxValue.value) * 100));
}

function formatNumber(val: number | null): string {
  if (val === null) return 'No data';
  return `${val.toLocaleString('en-US')} ${unitLabel.value}`;
}
</script>

<template>
  <article class="chart-card">
    <div class="chart-header">
      <div>
        <h3 class="chart-title font-display">{{ title }}</h3>
        <p class="chart-subtitle">{{ subtitle }}</p>
      </div>

      <div class="series-toggle" role="group" aria-label="Select trend metric">
        <button
          type="button"
          class="series-btn"
          :class="{ 'is-active': seriesMode === 'minutes' }"
          :aria-pressed="seriesMode === 'minutes'"
          @click="seriesMode = 'minutes'"
        >
          Active Minutes
        </button>
        <button
          type="button"
          class="series-btn"
          :class="{ 'is-active': seriesMode === 'steps' }"
          :aria-pressed="seriesMode === 'steps'"
          @click="seriesMode = 'steps'"
        >
          Daily Steps
        </button>
      </div>
    </div>

    <div class="chart-meta-row">
      <span class="meta-tag">{{ metricLabel }}</span>
      <span class="meta-unit">Unit: {{ unitLabel }} · Missing weeks marked "No data"</span>
    </div>

    <div class="bars-scroll">
      <div class="bars-grid" role="list" :aria-label="`${title} across 12 weeks`">
        <div
          v-for="point in points"
          :key="point.weekLabel"
          class="bar-col"
          role="listitem"
        >
          <div class="bar-value tabular-nums">
            {{ getValue(point) !== null ? getValue(point)!.toLocaleString('en-US') : 'No data' }}
          </div>

          <div class="bar-track" :class="{ 'is-missing': getValue(point) === null }">
            <div
              v-if="getValue(point) !== null"
              class="bar-fill"
              :style="{ height: `${getBarHeightPercent(point)}%` }"
              :title="`${point.weekLabel} (${point.startDate}): ${formatNumber(getValue(point))}`"
            />
            <span v-else class="missing-mark" aria-label="No data">N/A</span>
          </div>

          <div class="bar-week tabular-nums">{{ point.weekLabel }}</div>
          <div class="bar-date tabular-nums">{{ point.startDate.slice(5) }}</div>
        </div>
      </div>
    </div>
  </article>
</template>

<style scoped>
.chart-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
  box-shadow: var(--shadow-flat);
}

.chart-header {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
}

.chart-title {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 500;
}

.chart-subtitle {
  margin: var(--space-1) 0 0;
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.series-toggle {
  display: inline-flex;
  align-self: flex-start;
  padding: 3px;
  border-radius: var(--radius-pill);
  background: var(--bg-subtle);
  border: 1px solid var(--border-subtle);
}

.series-btn {
  padding: 0 var(--space-3);
  border: 0;
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--text-secondary);
  font-size: var(--text-xs);
  font-weight: 600;
  cursor: pointer;
}

.series-btn.is-active {
  background: var(--accent-primary);
  color: var(--accent-primary-ink);
}

.chart-meta-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--space-2);
  padding-bottom: var(--space-3);
  margin-bottom: var(--space-4);
  border-bottom: 1px solid var(--border-subtle);
  font-size: var(--text-xs);
  color: var(--text-muted);
}

.meta-tag {
  font-family: var(--font-mono);
  color: var(--text-secondary);
}

.bars-scroll {
  overflow-x: auto;
  padding-bottom: var(--space-2);
}

.bars-grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(54px, 1fr));
  gap: var(--space-2);
  align-items: end;
  min-width: 680px;
}

.bar-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.bar-value {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--text-secondary);
  white-space: nowrap;
}

.bar-track {
  width: 100%;
  height: 156px;
  background: var(--bg-subtle);
  border-radius: var(--radius-sm);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 4px;
  border: 1px solid var(--border-subtle);
}

.bar-track.is-missing {
  align-items: center;
  border-style: dashed;
}

.bar-fill {
  width: 100%;
  background: var(--accent-primary);
  border-radius: 4px;
  transition: height 200ms ease;
}

.missing-mark {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--text-muted);
}

.bar-week {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-weight: 600;
  color: var(--text-primary);
}

.bar-date {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--text-muted);
}

@media (min-width: 768px) {
  .chart-card {
    padding: var(--space-6);
  }

  .chart-header {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
}
</style>