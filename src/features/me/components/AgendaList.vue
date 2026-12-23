<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatDay, formatMonth } from '@/shared/util/time'
import type { AgendaDay } from '../model/buildAgenda'
import AbsenceCard from './AbsenceCard.vue'
import DutyCard from './DutyCard.vue'

/**
 * Agenda: hanya hari yang punya kegiatan, urut tanggal WIB (PRD frontend 14). Daftar menggulir
 * di dalam wadahnya sendiri ke hari ini atau hari tugas berikutnya, sehingga kartu batas jam
 * di atasnya tetap terlihat.
 */
const props = defineProps<{ days: readonly AgendaDay[]; month: string; today: string }>()
const { t } = useI18n()
const container = ref<HTMLElement | null>(null)

async function scrollToToday(): Promise<void> {
  await nextTick()
  const target = props.days.find((d) => d.date >= props.today)
  const box = container.value
  if (!target || !box) return
  const element = box.querySelector<HTMLElement>(`[data-date="${target.date}"]`)
  if (element) box.scrollTop = element.offsetTop - box.offsetTop
}

onMounted(scrollToToday)
watch(() => props.days, scrollToToday)
</script>

<template>
  <div
    ref="container"
    class="agenda"
    role="region"
    tabindex="0"
    :aria-label="t('me.agendaLabel', { month: formatMonth(`${month}-01`) })"
  >
    <p v-if="days.length === 0" class="muted">{{ t('me.emptyMonth') }}</p>
    <section
      v-for="day in days"
      :key="day.date"
      class="day"
      :data-date="day.date"
      data-testid="agenda-day"
    >
      <h3 class="date">
        {{ formatDay(day.date) }}
        <span v-if="day.date === today" class="today">{{ t('me.today') }}</span>
      </h3>
      <DutyCard v-for="duty in day.duties" :key="duty.key" :duty="duty" />
      <AbsenceCard v-for="absence in day.absences" :key="absence.key" :absence="absence" />
    </section>
  </div>
</template>

<style scoped>
.agenda {
  display: grid;
  gap: var(--space-4);
  max-height: 70vh;
  overflow-y: auto;
  padding-right: var(--space-1);
}

.day {
  display: grid;
  gap: var(--space-2);
}

.date {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
  font-size: var(--text-sm);
  text-transform: capitalize;
}

.today {
  padding: 0 var(--space-2);
  border-radius: var(--radius);
  background: var(--c-info-bg);
  color: var(--c-info-text);
  font-size: var(--text-xs);
  text-transform: none;
}

.muted {
  color: var(--c-text-muted);
}
</style>
