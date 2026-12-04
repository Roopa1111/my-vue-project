<!-- src/components/ConsoleShell.vue -->
<script setup lang="ts">
import { computed } from 'vue'
import { useConsoleStore } from '../composables/useConsoleStore'
import { useTheme } from '../composables/useTheme'
import type { UserRole } from '../types/console'

const { role, activeScreen, selectedGroup, auditLog, setRole } = useConsoleStore()

const { theme, toggleTheme } = useTheme()

const navItems = computed(() => {
  if (role.value === 'operations_admin') {
    return [
      { id: 'overview' as const, label: 'Overview', meta: 'Platform & Cohorts' },
      { id: 'members' as const, label: 'Members & Audit', meta: 'Directory & Trail' },
    ]
  }

  return [
    { id: 'overview' as const, label: 'Cohort Overview', meta: selectedGroup.value.name },
    { id: 'members' as const, label: 'Group Roster', meta: 'Members & Access' },
  ]
})

function handleRoleChange(nextRole: UserRole) {
  setRole(nextRole)
}
</script>

<template>
  <a href="#main-content" class="skip-link">Skip to main content</a>

  <div class="console-shell">
    <header class="topbar">
      <div class="topbar-inner">
        <div class="brand-block">
          <div class="brand-kicker-row">
            <span class="brand-kicker">100X Longevity</span>
          </div>
          <div class="brand-row">
            <h1 class="brand-title font-display">Operations Console</h1>
            <span class="role-pill">
              {{ role === 'operations_admin' ? '100X Operations Admin' : 'Group Admin' }}
            </span>
          </div>
        </div>

        <div class="header-controls">
          <div class="role-switcher" role="group" aria-label="Switch active role">
            <button
              type="button"
              class="role-btn"
              :class="{ 'is-active': role === 'operations_admin' }"
              :aria-pressed="role === 'operations_admin'"
              @click="handleRoleChange('operations_admin')"
            >
              Operations Admin
            </button>
            <button
              type="button"
              class="role-btn"
              :class="{ 'is-active': role === 'group_admin' }"
              :aria-pressed="role === 'group_admin'"
              @click="handleRoleChange('group_admin')"
            >
              Group Admin
            </button>
          </div>

          <button
            type="button"
            class="theme-btn"
            :aria-pressed="theme === 'dark'"
            aria-label="Switch light and dark theme"
            @click="toggleTheme"
          >
            <span class="theme-dot" aria-hidden="true"></span>
            <span>{{ theme === 'light' ? 'Light' : 'Dark' }}</span>
          </button>
        </div>
      </div>

      <nav class="subnav" aria-label="Primary workspace navigation">
        <div class="subnav-inner">
          <div class="nav-tabs" role="tablist" aria-label="Console screens">
            <button
              v-for="item in navItems"
              :key="item.id"
              type="button"
              role="tab"
              class="nav-tab"
              :class="{ 'is-active': activeScreen === item.id }"
              :aria-selected="activeScreen === item.id"
              @click="activeScreen = item.id"
            >
              <span class="nav-label">{{ item.label }}</span>
              <span class="nav-meta">{{ item.meta }}</span>
            </button>
          </div>

          <div v-if="role === 'operations_admin'" class="ops-status-strip">
            <span class="status-label">Audit Stream</span>
            <span class="status-value tabular-nums">{{ auditLog.length }} recorded events</span>
          </div>

          <div v-else class="cohort-status-strip">
            <span class="status-label">Scoped Cohort</span>
            <span class="status-value">{{ selectedGroup.name }}</span>
          </div>
        </div>
      </nav>
    </header>

    <main id="main-content" class="main-container" tabindex="-1">
      <slot />
    </main>
  </div>
</template>

<style scoped>
.console-shell {
  min-height: 100vh;
  background: var(--bg-canvas);
  color: var(--text-primary);
}

.topbar {
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border-subtle);
}

.topbar-inner {
  max-width: var(--container-max);
  margin: 0 auto;
  padding: var(--space-4);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.brand-kicker {
  display: block;
  font-family: var(--font-serif);
  font-size: var(--text-xs);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.brand-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-1);
}

.brand-title {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 600;
  line-height: 1.2;
}

.role-pill {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: var(--radius-pill);
  font-family: var(--font-serif);
  font-size: var(--text-xx);
  background: var(--accent-secondary-bg);
  color: var(--accent-secondary);
  border: 1px solid var(--border-subtle);
}

.header-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.role-switcher {
  display: inline-flex;
  padding: 3px;
  border-radius: var(--radius-pill);
  background: var(--bg-subtle);
  border: 1px solid var(--border-subtle);
}

.role-btn {
  padding: 0 var(--space-4);
  border: 0;
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--text-secondary);
  font-size: var(--text-sm);
  font-weight: 500;
  cursor: pointer;
  transition:
    background-color 150ms ease,
    color 150ms ease;
}

.role-btn.is-active {
  background: var(--accent-primary);
  color: var(--accent-primary-ink);
}

.theme-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  padding: 0 var(--space-4);
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-strong);
  background: var(--bg-surface);
  color: var(--text-primary);
  font-size: var(--text-sm);
  font-weight: 500;
  cursor: pointer;
}

.theme-btn:hover {
  background: var(--bg-subtle);
}

.theme-dot {
  width: 8px;
  height: 8px;
  border-radius: var(--radius-pill);
  background: var(--accent-secondary);
}

/* Mobile-only adjustments (< 768px) */
@media (max-width: 767px) {
  .topbar-inner {
    position: relative;
    gap: var(--space-3);
  }

  .brand-kicker-row {
    display: flex;
    align-items: center;
    min-height: 26px;
    padding-right: 78px;
  }

  .brand-row {
    gap: var(--space-2);
  }

  .role-switcher {
    width: 100%;
  }

  .role-btn {
    flex: 1 1 0;
    min-height: 34px;
    padding: 0 var(--space-3);
    font-size: var(--text-xs);
  }

  .theme-btn {
    position: absolute;
    top: var(--space-4);
    right: var(--space-4);
    gap: 5px;
    min-height: 26px;
    padding: 0 9px;
    font-size: var(--text-xs);
    line-height: 1;
  }

  .theme-dot {
    width: 6px;
    height: 6px;
  }
}

.subnav {
  background: var(--bg-canvas);
  border-top: 1px solid var(--border-subtle);
}

.subnav-inner {
  max-width: var(--container-max);
  margin: 0 auto;
  padding: var(--space-3) var(--space-4);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.nav-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-2);
}

.nav-tab {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-md);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--text-primary);
  text-align: left;
  cursor: pointer;
  transition:
    border-color 150ms ease,
    background-color 150ms ease;
}

.nav-tab.is-active {
  border-color: var(--accent-primary);
  background: var(--bg-subtle);
}

.nav-label {
  font-size: var(--text-sm);
  font-weight: 600;
}

.nav-meta {
  font-size: var(--text-xs);
  color: var(--text-muted);
}

.ops-status-strip,
.cohort-status-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  font-size: var(--text-xs);
}

.status-label {
  font-family: var(--font-serif);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-muted);
}

.status-value {
  color: var(--text-primary);
  font-weight: 500;
}

.main-container {
  max-width: var(--container-max);
  margin: 0 auto;
  padding: var(--space-6) var(--space-4) var(--space-10);
}

@media (min-width: 768px) {
  .topbar-inner {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    padding: var(--space-5) var(--space-8);
  }

  .subnav-inner {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    padding: var(--space-3) var(--space-8);
  }

  .nav-tabs {
    display: inline-flex;
    gap: var(--space-3);
  }

  .nav-tab {
    min-width: 190px;
  }

  .main-container {
    padding: var(--space-8) var(--space-8) var(--space-10);
  }
}

@media (min-width: 1280px) {
  .topbar-inner,
  .subnav-inner,
  .main-container {
    padding-left: var(--space-10);
    padding-right: var(--space-10);
  }
}
</style>
