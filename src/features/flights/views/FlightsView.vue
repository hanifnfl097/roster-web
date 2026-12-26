<script setup lang="ts">
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import Column from 'primevue/column'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import type { FlightQuery, FlightResponse } from '@/api/types'
import ConfirmDialog from '@/shared/components/ConfirmDialog.vue'
import EmptyState from '@/shared/components/EmptyState.vue'
import PagedTable from '@/shared/components/PagedTable.vue'
import StatusBadge from '@/shared/components/StatusBadge.vue'
import TimeText from '@/shared/components/TimeText.vue'
import { useNotify } from '@/shared/composables/useNotify'
import { usePeriodList } from '@/shared/composables/usePeriodList'
import { usePermissions } from '@/shared/composables/usePermissions'
import { useReferenceOptions } from '@/shared/composables/useReferenceData'
import { useRouteFilters } from '@/shared/composables/useRouteFilters'
import FlightFormDialog from '../components/FlightFormDialog.vue'
import {
  FLIGHT_STATUSES,
  FLIGHT_STATUS_LABEL_KEYS,
  canDeleteFlight,
  defaultPeriodId,
  isEditablePeriod,
} from '../model/flightRules'
import { useFlightList, useFlightMutations } from '../queries/useFlights'

/**
 * Penerbangan satu periode (PRD frontend 13). Periode, rentang tanggal, status, dan "belum masuk
 * pairing" tersimpan di URL. Tombol tulis hanya pada periode DRAFT.
 */
const PAGE_SIZE = 20
const ALL = 'ALL'
const DATE = /^\d{4}-\d{2}-\d{2}$/
const { t } = useI18n()
const notify = useNotify()
const { can } = usePermissions()
const refData = useReferenceOptions()
const periodList = usePeriodList()
const filters = useRouteFilters()
const periodParam = filters.param('period')
const from = filters.param('from', { pattern: DATE })
const to = filters.param('to', { pattern: DATE })
const status = filters.param('status', { fallback: ALL, allowed: [ALL, ...FLIGHT_STATUSES] })
const unassigned = computed<boolean>({
  get: () => filters.get('unassigned') === 'true',
  set: (value) => filters.patch({ unassigned: value || null, page: null }),
})

const periods = computed(() => periodList.data.value?.content ?? [])
const periodId = computed(() => periodParam.value || defaultPeriodId(periods.value) || '')
watch(
  () => periodParam.value === '' && periodId.value !== '',
  (needsDefault) => {
    if (needsDefault) filters.patch({ period: periodId.value })
  },
  { immediate: true },
)
const period = computed(() => periods.value.find((p) => p.id === periodId.value) ?? null)
const editable = computed(() => can('editPeriodFlightsPairings') && isEditablePeriod(period.value))

const query = computed<FlightQuery & { periodId?: string }>(() => ({
  periodId: periodId.value || undefined,
  from: from.value || undefined,
  to: to.value || undefined,
  status: status.value === ALL ? undefined : (status.value as FlightQuery['status']),
  unassigned: unassigned.value || undefined,
  page: filters.page.value,
  size: PAGE_SIZE,
  sort: 'schedDeparture,asc',
}))
const list = useFlightList(query)
const rows = computed(() => list.data.value?.content ?? [])
const total = computed(() => list.data.value?.page?.totalElements ?? 0)

const periodOptions = computed(() =>
  periods.value.map((p) => ({ value: p.id ?? '', label: p.name ?? '' })),
)
const statusOptions = computed(() => [
  { value: ALL, label: t('flights.allStatuses') },
  ...FLIGHT_STATUSES.map((value) => ({ value, label: t(FLIGHT_STATUS_LABEL_KEYS[value]) })),
])

const formOpen = ref(false)
const editing = ref<FlightResponse | null>(null)
function openCreate(): void {
  editing.value = null
  formOpen.value = true
}
function openEdit(row: FlightResponse): void {
  editing.value = row
  formOpen.value = true
}

const { remove } = useFlightMutations()
const removing = ref<FlightResponse | null>(null)
const confirmOpen = ref(false)
function askRemove(row: FlightResponse): void {
  removing.value = row
  confirmOpen.value = true
}
async function confirmRemove(): Promise<void> {
  const row = removing.value
  if (!row?.id) return
  try {
    await remove.mutateAsync({ id: row.id, version: row.version ?? 0 })
    notify.success(t('flights.removed', { flightNo: row.flightNo ?? '' }))
  } catch (error) {
    notify.error(error)
    void list.refetch()
  } finally {
    confirmOpen.value = false
  }
}
function statusLabel(row: FlightResponse): string {
  return row.status ? t(FLIGHT_STATUS_LABEL_KEYS[row.status]) : ''
}
function route(row: FlightResponse): string {
  return `${refData.airportCode(row.originId)} → ${refData.airportCode(row.destinationId)}`
}
</script>

<template>
  <section class="list-page">
    <header class="list-page-head">
      <h1 tabindex="-1" data-page-heading>{{ t('pages.flights') }}</h1>
      <Button v-if="editable" :label="t('flights.add')" icon="pi pi-plus" @click="openCreate" />
    </header>
    <div class="list-filters">
      <div class="filter-field">
        <label id="flights-period-label" for="flights-period">{{ t('flights.period') }}</label>
        <Select
          v-model="periodParam"
          input-id="flights-period"
          aria-labelledby="flights-period-label"
          :options="periodOptions"
          option-label="label"
          option-value="value"
          :loading="periodList.isPending.value"
        />
      </div>
      <div class="filter-field">
        <label for="flights-from">{{ t('flights.from') }}</label>
        <InputText id="flights-from" v-model="from" type="date" />
      </div>
      <div class="filter-field">
        <label for="flights-to">{{ t('flights.to') }}</label>
        <InputText id="flights-to" v-model="to" type="date" />
      </div>
      <span class="filter-field">
        <label id="flights-status-label" for="flights-status">{{
          t('flights.statusFilter')
        }}</label>
        <Select
          v-model="status"
          input-id="flights-status"
          aria-labelledby="flights-status-label"
          :options="statusOptions"
          option-label="label"
          option-value="value"
        />
      </span>
      <div class="check">
        <Checkbox v-model="unassigned" input-id="flights-unassigned" binary />
        <label for="flights-unassigned">{{ t('flights.unassignedOnly') }}</label>
      </div>
    </div>
    <p v-if="period && !isEditablePeriod(period)" class="note">{{ t('flights.readOnlyNote') }}</p>
    <PagedTable
      :value="rows"
      :label="t('flights.tableLabel')"
      :loading="list.isFetching.value"
      :error="list.error.value"
      lazy
      :rows="PAGE_SIZE"
      :first="filters.page.value * PAGE_SIZE"
      :total-records="total"
      @page="filters.setPage($event.page)"
      @retry="list.refetch()"
    >
      <Column field="flightNo" :header="t('flights.flightNo')" />
      <Column :header="t('flights.route')">
        <template #body="{ data }"
          ><span class="nowrap">{{ route(data) }}</span></template
        >
      </Column>
      <Column :header="t('flights.aircraftType')">
        <template #body="{ data }">{{ refData.typeCode(data.aircraftTypeId) }}</template>
      </Column>
      <Column :header="t('flights.departure')">
        <template #body="{ data }"
          ><TimeText :value="data.schedDeparture" mode="datetime"
        /></template>
      </Column>
      <Column :header="t('flights.arrival')">
        <template #body="{ data }"
          ><TimeText :value="data.schedArrival" mode="datetime"
        /></template>
      </Column>
      <Column :header="t('flights.statusLabel')">
        <template #body="{ data }">
          {{ statusLabel(data) }}
        </template>
      </Column>
      <Column :header="t('flights.pairing')">
        <template #body="{ data }">
          <StatusBadge v-if="data.pairingId" kind="flightUse" value="ASSIGNED" />
          <StatusBadge v-else kind="flightUse" value="FREE" />
        </template>
      </Column>
      <Column v-if="editable" :header="t('flights.actions')">
        <template #body="{ data }">
          <div class="actions">
            <Button
              :label="t('flights.edit')"
              :aria-label="t('flights.editFor', { flightNo: data.flightNo })"
              text
              size="small"
              @click="openEdit(data)"
            />
            <Button
              v-if="canDeleteFlight(data)"
              :label="t('flights.remove')"
              :aria-label="t('flights.removeFor', { flightNo: data.flightNo })"
              severity="danger"
              text
              size="small"
              @click="askRemove(data)"
            />
          </div>
        </template>
      </Column>
      <template #empty>
        <EmptyState :title="t('flights.empty')" :body="t('flights.emptyBody')" />
      </template>
    </PagedTable>
    <FlightFormDialog
      v-if="periodId"
      v-model:visible="formOpen"
      :period-id="periodId"
      :flight="editing"
      @reload="list.refetch()"
    />
    <ConfirmDialog
      v-model:visible="confirmOpen"
      :title="t('flights.removeTitle', { flightNo: removing?.flightNo ?? '' })"
      :confirm-label="t('flights.remove')"
      danger
      :loading="remove.isPending.value"
      @confirm="confirmRemove"
    >
      {{ t('flights.removeBody') }}
    </ConfirmDialog>
  </section>
</template>

<style scoped>
.check {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.5rem;
}

.note {
  margin: 0;
  color: var(--c-text-muted);
}

.actions {
  display: flex;
  gap: var(--space-1);
}
</style>
