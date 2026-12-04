<!-- src/components/TrendChart12Weeks.vue -->
<script setup lang="ts">
import { computed, ref } from 'vue'
import type { WeeklyTrendPoint } from '../types/console'

const props = defineProps<{
  title: string
  subtitle: string
  points: WeeklyTrendPoint[]
}>()

type SeriesMode = 'minutes' | 'steps'
const seriesMode = ref<SeriesMode>('minutes')

const metricLabel = computed(() =>
  seriesMode.value === 'minutes' ? 'Avg Active Minutes / Week' : 'Avg Daily Steps',
)

const unitLabel = computed(() => (seriesMode.value === 'minutes' ? 'min' : 'steps'))

const maxValue = computed(() => {
  const values = props.points
    .map((p) => (seriesMode.value === 'minutes' ? p.avgActiveMinutes : p.avgDailySteps))
    .filter((v): v is number => v !== null)
  return values.length > 0 ? Math.max(...values) : 1
})

function getValue(point: WeeklyTrendPoint): number | null {
  return seriesMode.value === 'minutes' ? point.avgActiveMinutes : point.avgDailySteps
}

function getBarHeightPercent(point: WeeklyTrendPoint): number {
  const val = getValue(point)
  if (val === null) return 0
  return Math.max(8, Math.round((val / maxValue.value) * 100))
}

function formatNumber(val: number | null): string {
  if (val === null) return 'No data'
  return `${val.toLocaleString('en-US')} ${unitLabel.value}`
}
</script>

<template>
  <article class="chart-card">
    <div class="chart-header">
      <div class="chart-heading">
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

    <div class="bars-wrapper">
      <div class="bars-grid" role="list" :aria-label="`${title} across 12 weeks`">
        <div v-for="point in points" :key="point.weekLabel" class="bar-col" role="listitem">
          <div class="bar-value tabular-nums" :title="formatNumber(getValue(point))">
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
  min-width: 0;
  max-width: 100%;
  width: 100%;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  padding: var(--space-4);
  box-shadow: var(--shadow-flat);
  overflow-x: clip;
}

.chart-heading {
  min-width: 0;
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
  overflow-wrap: anywhere;
}

.chart-subtitle {
  margin: var(--space-1) 0 0;
  font-size: var(--text-sm);
  color: var(--text-secondary);
  overflow-wrap: anywhere;
}

.series-toggle {
  display: inline-flex;
  /* flex-wrap: wrap; */
  align-self: flex-start;
  padding: 3px;
  border-radius: var(--radius-pill);
  background: var(--bg-subtle);
  border: 1px solid var(--border-subtle);
  max-width: 100%;
}

.series-btn {
  padding: 4px var(--space-3);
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
  font-family: var(--font-serif);
  color: var(--text-secondary);
}

.bars-wrapper {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  overflow: hidden;
}

.bars-grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 3px;
  align-items: end;
  width: 100%;
}

.bar-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 0;
  gap: 6px;
}

.bar-value {
  font-family: var(--font-serif);
  font-size: var(--text-xx);
  line-height: 1.2;
  text-align: center;
  color: var(--text-secondary);
  max-width: 100%;
  overflow-wrap: anywhere;
}

.bar-track {
  width: 100%;
  height: 148px;
  background: var(--bg-subtle);
  border-radius: var(--radius-sm);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 3px;
  border: 1px solid var(--border-subtle);
  min-width: 0;
}

.bar-track.is-missing {
  align-items: center;
  border-style: dashed;
}

.bar-fill {
  width: 100%;
  background: var(--accent-primary);
  border-radius: 3px;
  transition: height 200ms ease;
}

.missing-mark {
  font-family: var(--font-serif);
  font-size: 9px;
  color: var(--text-muted);
  overflow-wrap: anywhere;
}

.bar-week {
  font-family: var(--font-serif);
  font-size: 10px;
  line-height: 1.2;
  text-align: center;
  font-weight: 600;
  color: var(--text-primary);
  max-width: 100%;
  overflow-wrap: anywhere;
}

.bar-date {
  font-family: var(--font-serif);
  font-size: var(--text-xx);
  line-height: 1.2;
  text-align: center;
  color: var(--text-muted);
  max-width: 100%;
  overflow-wrap: anywhere;
}

@media (min-width: 640px) {
  .bars-grid {
    gap: var(--space-1);
  }

  .bar-value,
  .bar-date {
    font-size: 10px;
  }

  .bar-week {
    font-size: var(--text-xs);
  }

  .bar-track {
    height: 156px;
    padding: 4px;
  }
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

  .bars-grid {
    gap: var(--space-2);
  }

  .bar-value {
    font-size: 11px;
  }

  .bar-date {
    font-size: 11px;
  }
}
</style>
