// src/composables/useTheme.ts
import { ref, onMounted, onUnmounted } from 'vue';

export type ThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'longevity-console-theme';

function getInitialTheme(): ThemeMode {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (saved === 'light' || saved === 'dark') {
    return saved;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

const theme = ref<ThemeMode>('light');

export function useTheme() {
  function applyTheme(next: ThemeMode) {
    theme.value = next;
    document.documentElement.setAttribute('data-theme', next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }

  function toggleTheme() {
    applyTheme(theme.value === 'light' ? 'dark' : 'light');
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.altKey && event.key.toLowerCase() === 't') {
      event.preventDefault();
      toggleTheme();
    }
  }

  onMounted(() => {
    applyTheme(getInitialTheme());
    window.addEventListener('keydown', handleKeydown);
  });

  onUnmounted(() => {
    window.removeEventListener('keydown', handleKeydown);
  });

  return {
    theme,
    applyTheme,
    toggleTheme,
  };
}