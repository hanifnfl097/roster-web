<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { AgendaList, LimitCards, MonthPicker, buildAgenda } from '@/features/me'
import ErrorState from '@/shared/components/ErrorState.vue'
import LoadingSkeleton from '@/shared/components/LoadingSkeleton.vue'
import { monthRange, todayWib } from '@/shared/util/time'
import { useCrewLimits, useCrewSchedule } from '../queries/useCrew'

/**
 * Tab Jadwal dan batas (PRD frontend 13): komponen yang sama dengan /me, dari
 * GET /crew-members/{id}/schedule dan /limits (termasuk penugasan DRAFT).
 */
const props = defineProps<{ crewId: string }>()
const { t } = useI18n()
const today = todayWib()
const month = ref(today.slice(0, 7))
const range = computed(() => monthRange(month.value))
const asOf = computed(() =>
  today >= range.value.from && today <= range.value.to ? today : range.value.to,
)
const schedule = useCrewSchedule(() => props.crewId, range)
const limits = useCrewLimits(() => props.crewId, asOf)
const agenda = computed(() => (schedule.data.value ? buildAgenda(schedule.data.value) : []))
</script>

<template>
  <div class="tab">
    <MonthPicker v-model="month" />
    <LoadingSkeleton v-if="limits.isPending.value" :rows="3" />
    <ErrorState
      v-else-if="limits.error.value"
      :error="limits.error.value"
      @retry="limits.refetch()"
    />
    <LimitCards v-else :limits="limits.data.value" :as-of="asOf" />
    <h3 class="agenda-title">{{ t('crew.agendaTitle') }}</h3>
    <LoadingSkeleton v-if="schedule.isPending.value" :rows="4" />
    <ErrorState
      v-else-if="schedule.error.value"
      :error="schedule.error.value"
      @retry="schedule.refetch()"
    />
    <AgendaList v-else :days="agenda" :month="month" :today="today" />
  </div>
</template>

<style scoped>
.tab {
  display: grid;
  gap: var(--space-3);
}

.agenda-title {
  margin: 0;
  font-size: var(--text-md, 1rem);
}
</style>
