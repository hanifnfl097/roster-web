<script setup lang="ts">
import Button from 'primevue/button'
import { useI18n } from 'vue-i18n'
import { formatMonth, shiftMonth } from '@/shared/util/time'

/** Pemilih bulan: sebelumnya, nama bulan dan tahun, berikutnya (PRD frontend 14). */
const month = defineModel<string>({ required: true })
const { t } = useI18n()
</script>

<template>
  <div class="month-picker">
    <Button
      icon="pi pi-chevron-left"
      text
      rounded
      severity="secondary"
      :aria-label="t('me.prevMonth')"
      @click="month = shiftMonth(month, -1)"
    />
    <h2 class="label" aria-live="polite">{{ formatMonth(`${month}-01`) }}</h2>
    <Button
      icon="pi pi-chevron-right"
      text
      rounded
      severity="secondary"
      :aria-label="t('me.nextMonth')"
      @click="month = shiftMonth(month, 1)"
    />
  </div>
</template>

<style scoped>
.month-picker {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.label {
  min-width: 10rem;
  margin: 0;
  font-size: var(--text-lg);
  text-align: center;
  text-transform: capitalize;
}
</style>
