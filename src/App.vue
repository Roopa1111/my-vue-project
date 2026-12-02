<!-- src/App.vue -->
<script setup lang="ts">
import ConsoleShell from './components/ConsoleShell.vue';
import GroupRosterSection from './components/GroupRosterSection.vue';
import OpsMembersSection from './components/OpsMembersSection.vue';
import OverviewScreen from './components/OverviewScreen.vue';
import { useConsoleStore } from './composables/useConsoleStore';

const { role, activeScreen } = useConsoleStore();
</script>

<template>
  <ConsoleShell>
    <OverviewScreen v-if="activeScreen === 'overview'" />
    <template v-else>
      <OpsMembersSection v-if="role === 'operations_admin'" />
      <GroupRosterSection v-else />
    </template>
  </ConsoleShell>
</template>