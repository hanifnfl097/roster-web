<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { formatDate } from '@/shared/util/time'
import { ABSENCE_LABEL_KEYS } from '@/shared/util/domainLabels'
import type { AgendaAbsence } from '../model/buildAgenda'

defineProps<{ absence: AgendaAbsence }>()
const { t } = useI18n()
</script>

<template>
  <article class="absence" data-testid="absence-card">
    <span class="type">{{ absence.type ? t(ABSENCE_LABEL_KEYS[absence.type]) : '—' }}</span>
    <span class="muted">{{
      t('me.absenceRange', {
        start: formatDate(absence.startDate),
        end: formatDate(absence.endDate),
      })
    }}</span>
  </article>
</template>

<style scoped>
.absence {
  display: grid;
  gap: 2px;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--c-border);
  border-radius: var(--radius);
  background: var(--c-neutral-bg);
}

.type {
  font-weight: 600;
}

.muted {
  color: var(--c-text-muted);
  font-size: var(--text-sm);
}
</style>
