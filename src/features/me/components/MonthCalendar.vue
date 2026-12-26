<script setup lang="ts">
import Drawer from 'primevue/drawer'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ABSENCE_LABEL_KEYS, ABSENCE_SHORT_KEYS } from '@/shared/util/domainLabels'
import { shortPairingCode } from '@/shared/util/pairingCode'
import { formatDay, formatMonth } from '@/shared/util/time'
import type { AgendaDay, CalendarCell } from '../model/buildAgenda'
import AbsenceCard from './AbsenceCard.vue'
import DutyCard from './DutyCard.vue'

/**
 * Kalender bulan Senin sampai Minggu (PRD frontend 14). Mengetuk hari membuka lembar bawah
 * dengan rincian yang sama dengan kartu agenda, dan memilih hari itu sebagai asOf.
 */
const props = defineProps<{
  weeks: readonly CalendarCell[][]
  agenda: readonly AgendaDay[]
  month: string
  today: string
}>()
const selectedDay = defineModel<string | null>('selectedDay', { default: null })
const { t } = useI18n()
const sheetOpen = ref(false)

const WEEKDAY_KEYS = [
  'me.weekdays.mon',
  'me.weekdays.tue',
  'me.weekdays.wed',
  'me.weekdays.thu',
  'me.weekdays.fri',
  'me.weekdays.sat',
  'me.weekdays.sun',
] as const

const detail = computed(() => {
  const day = selectedDay.value
  const agendaDay = props.agenda.find((d) => d.date === day)
  const cell = props.weeks.flat().find((c) => c.date === day)
  // Absensi yang mencakup hari ini, walau kartunya di agenda ada pada hari pertamanya.
  const absences = props.agenda
    .flatMap((d) => d.absences)
    .filter((a) => day !== null && a.startDate <= day && a.endDate >= day)
  return { day, duties: agendaDay?.duties ?? cell?.duties ?? [], absences }
})

function summary(cell: CalendarCell): string {
  const parts = [
    ...cell.duties.map((d) => d.pairingCode),
    ...cell.absenceTypes.map((type) => (type ? t(ABSENCE_LABEL_KEYS[type]) : '—')),
  ]
  return parts.length
    ? t('me.cellBusy', { date: formatDay(cell.date), summary: parts.join(', ') })
    : t('me.cellEmpty', { date: formatDay(cell.date) })
}

function open(cell: CalendarCell): void {
  selectedDay.value = cell.date
  if (cell.duties.length || cell.absenceTypes.length) sheetOpen.value = true
}
</script>

<template>
  <div class="calendar-wrap">
    <table
      class="calendar"
      :aria-label="t('me.calendarLabel', { month: formatMonth(`${month}-01`) })"
    >
      <thead>
        <tr>
          <th v-for="key in WEEKDAY_KEYS" :key="key" scope="col">{{ t(key) }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(week, i) in weeks" :key="i">
          <td v-for="cell in week" :key="cell.date" :class="{ pad: !cell.inMonth }">
            <button
              v-if="cell.inMonth"
              type="button"
              class="cell"
              :class="{
                today: cell.date === today,
                selected: cell.date === selectedDay,
                busy: cell.duties.length > 0,
              }"
              :aria-label="summary(cell)"
              :aria-pressed="cell.date === selectedDay"
              :data-testid="`calendar-cell-${cell.date}`"
              @click="open(cell)"
            >
              <span class="num">{{ Number(cell.date.slice(8)) }}</span>
              <span
                v-for="duty in cell.duties"
                :key="duty.key"
                class="code"
                :title="duty.pairingCode"
                >{{ shortPairingCode(duty.pairingCode) }}</span
              >
              <span v-for="(type, j) in cell.absenceTypes" :key="j" class="abs">{{
                type ? t(ABSENCE_SHORT_KEYS[type]) : '—'
              }}</span>
            </button>
          </td>
        </tr>
      </tbody>
    </table>

    <Drawer
      v-model:visible="sheetOpen"
      position="bottom"
      :header="detail.day ? t('me.dayDetail', { date: formatDay(detail.day) }) : ''"
      :aria-label="detail.day ? t('me.dayDetail', { date: formatDay(detail.day) }) : ''"
      class="day-sheet"
      style="height: auto; max-height: 80vh"
    >
      <div class="sheet" data-testid="day-sheet">
        <DutyCard v-for="duty in detail.duties" :key="duty.key" :duty="duty" />
        <AbsenceCard v-for="absence in detail.absences" :key="absence.key" :absence="absence" />
      </div>
    </Drawer>
  </div>
</template>

<style scoped>
.calendar {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
}

th {
  padding: var(--space-1);
  color: var(--c-text-muted);
  font-size: var(--text-xs);
  font-weight: 600;
}

td {
  height: 4.5rem;
  padding: 2px;
  border: 1px solid var(--c-border);
  vertical-align: top;
}

td.pad {
  background: var(--c-neutral-bg);
}

.cell {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  width: 100%;
  height: 100%;
  padding: 2px 4px;
  overflow: hidden;
  border: 2px solid transparent;
  border-radius: var(--radius);
  background: transparent;
  color: var(--c-text);
  font: inherit;
  cursor: pointer;
}

.cell.busy {
  background: var(--c-info-bg);
}

.cell.today .num {
  border-radius: 999px;
  background: var(--c-primary);
  color: var(--c-primary-contrast);
}

.cell.selected {
  border-color: var(--c-primary);
}

.num {
  min-width: 1.5rem;
  font-size: var(--text-xs);
  font-weight: 600;
  text-align: center;
}

.code,
.abs {
  max-width: 100%;
  overflow: hidden;
  font-size: var(--text-xs);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.code {
  color: var(--c-info-text);
  font-weight: 600;
}

.abs {
  color: var(--c-neutral-text);
}

.sheet {
  display: grid;
  gap: var(--space-2);
}

@media (max-width: 480px) {
  /* Minimal 12 px; kode panjang boleh patah di sel sempit (audit UI v1.1.1). */
  .code {
    font-size: var(--text-xs);
    overflow-wrap: anywhere;
  }
}
</style>
