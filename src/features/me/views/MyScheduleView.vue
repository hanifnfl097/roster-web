<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'
import Button from 'primevue/button'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import TabPanel from 'primevue/tabpanel'
import TabPanels from 'primevue/tabpanels'
import Tabs from 'primevue/tabs'
import { computed, defineAsyncComponent, provide, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { ApiError } from '@/api/errors'
import type { SwapSource } from '@/features/swaps'
import EmptyState from '@/shared/components/EmptyState.vue'
import ErrorState from '@/shared/components/ErrorState.vue'
import LoadingSkeleton from '@/shared/components/LoadingSkeleton.vue'
import { useNotify } from '@/shared/composables/useNotify'
import { usePermissions } from '@/shared/composables/usePermissions'
import { usePeriodList } from '@/shared/composables/usePeriodList'
import { useSessionStore } from '@/shared/session'
import { isMonth, isoWeekdayWib, isPast, monthRange, todayWib } from '@/shared/util/time'
import AgendaList from '../components/AgendaList.vue'
import LimitCards from '../components/LimitCards.vue'
import MonthCalendar from '../components/MonthCalendar.vue'
import MonthPicker from '../components/MonthPicker.vue'
import { buildAgenda, buildCalendar, type AgendaDuty } from '../model/buildAgenda'
import { pickAsOf, pickStartMonth } from '../model/pickStartMonth'
import { SWAP_ACTION } from '../model/swapAction'
import { useDownloadCalendar, useMyLimits, useMySchedule } from '../queries/useMeQueries'

/**
 * Jadwal pribadi kru (PRD frontend 14): kapan terbang berikutnya, dan berapa jam terbang yang
 * masih boleh diambil. Bulan (month) dan hari terpilih (date) ada di URL. Tombol Tukar pada kartu
 * duty muncul bila fitur tukar jadwal aktif (swapEnabled dari rute, FM3).
 */
const props = withDefaults(defineProps<{ swapEnabled?: boolean }>(), { swapEnabled: false })
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const notify = useNotify()
const store = useSessionStore()
const periodList = usePeriodList()
const download = useDownloadCalendar()
const wide = useMediaQuery('(min-width: 768px)')

const today = todayWib()
const linked = computed(() => Boolean(store.user?.crewMemberId))

const startMonth = computed(() =>
  periodList.data.value ? pickStartMonth(periodList.data.value.content ?? [], today) : null,
)
const month = computed<string | null>({
  get: () => (isMonth(route.query.month) ? route.query.month : startMonth.value),
  set: (value) => {
    void router.replace({ query: { ...route.query, month: value ?? undefined, date: undefined } })
  },
})
const selectedDay = computed<string | null>({
  get: () => {
    const value = route.query.date
    if (typeof value !== 'string' || !month.value) return null
    const { from, to } = monthRange(month.value)
    return value >= from && value <= to ? value : null
  },
  set: (value) => {
    void router.replace({ query: { ...route.query, date: value ?? undefined } })
  },
})
const asOf = computed(() => (month.value ? pickAsOf(month.value, today, selectedDay.value) : null))

const schedule = useMySchedule(() => (linked.value ? month.value : null))
const limits = useMyLimits(() => (linked.value ? asOf.value : null))

const notLinked = computed(
  () =>
    !linked.value ||
    [schedule.error.value, limits.error.value].some(
      (e) => e instanceof ApiError && e.status === 404,
    ),
)
const agenda = computed(() => (schedule.data.value ? buildAgenda(schedule.data.value) : []))
const weeks = computed(() =>
  month.value
    ? buildCalendar(month.value, agenda.value, isoWeekdayWib, monthRange(month.value).to)
    : [],
)

const tab = ref<string>(wide.value ? 'calendar' : 'agenda')

const { can } = usePermissions()
// Dialog tukar (dan modul swaps beserta DataTable-nya) baru diunduh saat kru pertama kali
// menekan Tukar, agar /me tetap ringan pada 4G. Keadaan awal dialog sama dengan hasil reset-nya.
const SwapRequestDialog = defineAsyncComponent(() =>
  import('@/features/swaps').then((m) => m.SwapRequestDialog),
)
const swapSource = ref<SwapSource | null>(null)
const swapOpen = ref(false)
const swapMounted = ref(false)
provide(SWAP_ACTION, {
  canSwap(duty: AgendaDuty): boolean {
    if (!props.swapEnabled || !can('requestSwap') || !duty.assignmentId) return false
    const period = periodList.data.value?.content?.find((p) => p.id === duty.periodId)
    return period?.status === 'PUBLISHED' && !isPast(duty.report)
  },
  open(duty: AgendaDuty): void {
    if (!duty.assignmentId) return
    swapSource.value = {
      assignmentId: duty.assignmentId,
      pairingCode: duty.pairingCode,
      position: duty.position,
      report: duty.report,
    }
    swapMounted.value = true
    swapOpen.value = true
  },
})

async function downloadIcs(): Promise<void> {
  if (!month.value) return
  try {
    await download.mutateAsync(month.value)
  } catch (error) {
    notify.error(error)
  }
}
</script>

<template>
  <section class="page">
    <header class="page-head">
      <h1 tabindex="-1" data-page-heading>{{ t('pages.me') }}</h1>
      <Button
        v-if="month && !notLinked"
        :label="t('me.download')"
        icon="pi pi-download"
        severity="secondary"
        outlined
        size="small"
        :loading="download.isPending.value"
        @click="downloadIcs"
      />
    </header>

    <EmptyState
      v-if="notLinked"
      icon="pi pi-user"
      :title="t('me.notLinked')"
      :body="t('me.notLinkedBody')"
    />
    <ErrorState
      v-else-if="periodList.error.value"
      :error="periodList.error.value"
      @retry="periodList.refetch()"
    />
    <LoadingSkeleton v-else-if="periodList.isPending.value" :rows="4" />
    <EmptyState
      v-else-if="!month"
      icon="pi pi-calendar"
      :title="t('me.noPublished')"
      :body="t('me.noPublishedBody')"
    />
    <template v-else>
      <MonthPicker v-model="month" />
      <ErrorState v-if="limits.error.value" :error="limits.error.value" @retry="limits.refetch()" />
      <LimitCards v-else-if="asOf" :limits="limits.data.value" :as-of="asOf" />

      <ErrorState
        v-if="schedule.error.value"
        :error="schedule.error.value"
        @retry="schedule.refetch()"
      />
      <LoadingSkeleton v-else-if="schedule.isPending.value" :rows="3" />
      <Tabs v-else v-model:value="tab">
        <TabList :aria-label="t('me.view')">
          <Tab value="agenda">{{ t('me.agenda') }}</Tab>
          <Tab value="calendar">{{ t('me.calendar') }}</Tab>
        </TabList>
        <TabPanels>
          <TabPanel value="agenda">
            <AgendaList :days="agenda" :month="month" :today="today" />
          </TabPanel>
          <TabPanel value="calendar">
            <MonthCalendar
              v-model:selected-day="selectedDay"
              :weeks="weeks"
              :agenda="agenda"
              :month="month"
              :today="today"
            />
          </TabPanel>
        </TabPanels>
      </Tabs>
    </template>
    <SwapRequestDialog
      v-if="swapEnabled && swapMounted"
      v-model:visible="swapOpen"
      :source="swapSource"
    />
  </section>
</template>

<style scoped>
.page {
  display: grid;
  gap: var(--space-4);
  max-width: 64rem;
  min-width: 0;
}

.page-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.page-head h1 {
  margin: 0;
}

:deep(.p-tabpanels) {
  padding-inline: 0;
}
</style>
