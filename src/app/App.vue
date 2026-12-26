<script setup lang="ts">
import Toast from 'primevue/toast'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterView } from 'vue-router'
import { useSessionStore } from '@/shared/session'
import { syncDocumentRole } from './documentRole'

const { t } = useI18n()
const store = useSessionStore()
syncDocumentRole(store)
const booting = computed(() => store.status === 'unknown' || store.status === 'restoring')
</script>

<template>
  <Toast position="top-right" />
  <div v-if="booting" class="boot" role="status" aria-live="polite">
    <i class="pi pi-spin pi-spinner" aria-hidden="true" />
    <span>{{ t('auth.restoring') }}</span>
  </div>
  <RouterView v-else />
</template>

<style scoped>
.boot {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-height: 100vh;
  color: var(--c-text-muted);
}
</style>
