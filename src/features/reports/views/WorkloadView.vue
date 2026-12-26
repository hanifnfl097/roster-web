<script setup lang="ts">
import Column from 'primevue/column'
import Select from 'primevue/select'
import { computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Position } from '@/api/types'
import DurationText from '@/shared/components/DurationText.vue'
import EmptyState from '@/shared/components/EmptyState.vue'
import ErrorState from '@/shared/components/ErrorState.vue'
import LoadingSkeleton from '@/shared/components/LoadingSkeleton.vue'
import PagedTable from '@/shared/components/PagedTable.vue'
import { usePeriodList } from '@/shared/composables/usePeriodList'
import { useRouteFilters } from '@/shared/composables/useRouteFilters'
import { POSITION_LABEL_KEYS, POSITION_ORDER } from '@/shared/util/domainLabels'
import { minutesToDuration } from '@/shared/util/time'
import WorkloadChart from '../components/WorkloadChart.vue'
import { byPosition, defaultReportPeriodId, flightSpread } from '../model/workload'
import { useWorkload } from '../queries/useWorkload'

/**
 * Laporan beban kerja (PRD frontend 16): pilih periode, lalu tabel per kru yang dapat diurutkan
 * dan difilter posisi, satu grafik jam terbang, dan ringkasan. Agregat per posisi dari backend
 * ditampilkan apa adanya; hanya rata-rata dan simpangan di atas yang dihitung di klien.
 */
const ALL = 'ALL'
const { t } = useI18n()
const periodList = usePeriodList()
const filters = useRouteFilters()
const periodParam = filters.param('period')
const positionParam = filters.param('position', {
  fallback: ALL,
  allowed: [ALL, ...POSITION_ORDER],
})

const periods = computed(() => periodList.data.value?.content ?? [])
const periodId = computed(() => periodParam.value || defaultReportPeriodId(periods.value) || '')
watch(
  () => periodParam.value === '' && periodId.value !== '',
  (needsDefault) => {
    if (needsDefault) filters.patch({ period: periodId.value })
  },
  { immediate: true },
)
const report = useWorkload(periodId)
const position = computed<Position | null>(() =>
  positionParam.value === ALL ? null : (positionParam.value as Position),
)
const crewRows = computed(() => byPosition(report.data.value?.crew ?? [], position.value))
const spread = computed(() => flightSpread(crewRows.value))
const positionRows = computed(() =>
  [...(report.data.value?.positions ?? [])]
    .filter((p) => !position.value || p.position === position.value)
    .sort(
      (a, b) =>
        POSITION_ORDER.indexOf(a.position as Position) -
        POSITION_ORDER.indexOf(b.position as Position),
    ),
)

const periodOptions = computed(() =>
  periods.value.map((p) => ({ value: p.id ?? '', label: p.name ?? '' })),
)
const positionOptions = computed(() => [
  { value: ALL, label: t('reports.allPositions') },
  ...POSITION_ORDER.map((value) => ({ value, label: t(POSITION_LABEL_KEYS[value]) })),
])
function positionLabel(value: string | undefined): string {
  return value && value in POSITION_LABEL_KEYS ? t(POSITION_LABEL_KEYS[value as Position]) : ''
}
</script>

<template>
  <section class="list-page">
    <header class="list-page-head">
      <h1 tabindex="-1" data-page-heading>{{ t('pages.reportsWorkload') }}</h1>
    </header>
    <div class="list-filters">
      <span class="filter-field">
        <label id="report-period-label" for="report-period">{{ t('reports.period') }}</label>
        <Select
          v-model="periodParam"
          input-id="report-period"
          aria-labelledby="report-period-label"
          :options="periodOptions"
          option-label="label"
          option-value="value"
          :placeholder="t('reports.choosePeriod')"
          :loading="periodList.isPending.value"
        />
      </span>
      <span class="filter-field">
        <label id="report-position-label" for="report-position">{{
          t('reports.positionFilter')
        }}</label>
        <Select
          v-model="positionParam"
          input-id="report-position"
          aria-labelledby="report-position-label"
          :options="positionOptions"
          option-label="label"
          option-value="value"
        />
      </span>
    </div>

    <EmptyState v-if="!periodId && !periodList.isPending.value" :title="t('reports.noPeriods')" />
    <ErrorState
      v-else-if="report.error.value"
      :error="report.error.value"
      @retry="report.refetch()"
    />
    <LoadingSkeleton v-else-if="!report.data.value" :rows="8" />
    <template v-else>
      <section class="tiles" :aria-label="t('reports.summaryLabel')" data-testid="workload-summary">
        <div class="tile">
          <span class="tile-label">{{ t('reports.meanFlight') }}</span>
          <strong class="tile-value">{{ minutesToDuration(spread.mean) }}</strong>
        </div>
        <div class="tile">
          <span class="tile-label">{{ t('reports.stdDevFlight') }}</span>
          <strong class="tile-value">{{ minutesToDuration(spread.stdDev) }}</strong>
        </div>
        <div class="tile">
          <span class="tile-label">{{ t('reports.crewCount') }}</span>
          <strong class="tile-value">{{ spread.n }}</strong>
        </div>
        <p class="tile-note">{{ t('reports.clientComputed') }}</p>
      </section>

      <WorkloadChart v-if="crewRows.length" :rows="crewRows" />

      <h2 class="section-title">{{ t('reports.crewTitle') }}</h2>
      <PagedTable
        :value="crewRows"
        :label="t('reports.crewTableLabel')"
        data-key="crewMemberId"
        :rows="500"
      >
        <Column field="fullName" :header="t('reports.name')" sortable>
          <template #body="{ data }">
            {{ data.fullName }} <span class="muted">({{ data.employeeNo }})</span>
          </template>
        </Column>
        <Column field="position" :header="t('reports.position')" sortable>
          <template #body="{ data }">{{ positionLabel(data.position) }}</template>
        </Column>
        <Column field="flightMinutes" :header="t('reports.flightTime')" sortable>
          <template #body="{ data }"><DurationText :minutes="data.flightMinutes ?? 0" /></template>
        </Column>
        <Column field="fdpMinutes" :header="t('reports.fdp')" sortable>
          <template #body="{ data }"><DurationText :minutes="data.fdpMinutes ?? 0" /></template>
        </Column>
        <Column field="dutyDays" :header="t('reports.dutyDays')" sortable />
        <Column field="layoverNights" :header="t('reports.layoverNights')" sortable />
        <Column field="daysOff" :header="t('reports.daysOff')" sortable />
        <template #empty><EmptyState :title="t('reports.empty')" /></template>
      </PagedTable>

      <h2 class="section-title">{{ t('reports.positionsTitle') }}</h2>
      <PagedTable
        :value="positionRows"
        :label="t('reports.positionsTableLabel')"
        data-key="position"
        :rows="20"
      >
        <Column :header="t('reports.position')">
          <template #body="{ data }">{{ positionLabel(data.position) }}</template>
        </Column>
        <Column field="crewCount" :header="t('reports.crewCount')" />
        <Column :header="t('reports.mean')">
          <template #body="{ data }"><DurationText :minutes="data.mean ?? 0" /></template>
        </Column>
        <Column :header="t('reports.stdDev')">
          <template #body="{ data }"><DurationText :minutes="data.stdDev ?? 0" /></template>
        </Column>
        <Column :header="t('reports.min')">
          <template #body="{ data }"><DurationText :minutes="data.min ?? 0" /></template>
        </Column>
        <Column :header="t('reports.max')">
          <template #body="{ data }"><DurationText :minutes="data.max ?? 0" /></template>
        </Column>
      </PagedTable>
      <p class="tile-note">{{ t('reports.serverComputed') }}</p>
    </template>
  </section>
</template>

<style scoped>
.tiles {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: var(--space-3);
}

.tile {
  display: grid;
  gap: var(--space-1);
  padding: var(--space-3);
  border: 1px solid var(--c-border);
  border-radius: var(--radius);
  background: #fff;
}

.tile-label {
  color: var(--c-text-muted);
  font-size: var(--text-sm);
}

.tile-value {
  font-size: 1.5rem;
  font-variant-numeric: tabular-nums;
}

.tile-note {
  grid-column: 1 / -1;
  margin: 0;
  color: var(--c-text-muted);
  font-size: var(--text-sm);
}

.section-title {
  margin: var(--space-2) 0 0;
  font-size: 1.125rem;
}

.muted {
  color: var(--c-text-muted);
}
</style>
