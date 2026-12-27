<script setup lang="ts">
import Checkbox from 'primevue/checkbox'
import Column from 'primevue/column'
import Select from 'primevue/select'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import PagedTable from '@/shared/components/PagedTable.vue'
import TimeText from '@/shared/components/TimeText.vue'
import DateField from '@/shared/components/DateField.vue'
import { toWibDate } from '@/shared/util/time'
import { filterPairingRows, type PairingRow, type PairingRowFilter } from '../model/pairingRows'

const props = withDefaults(
  defineProps<{
    rows: readonly PairingRow[]
    loading?: boolean
    error?: unknown
    selectedId?: string | null
  }>(),
  { loading: false, error: undefined, selectedId: null },
)
/** "Hanya yang belum penuh" dikirim ke API (unfilled=true), karena itu terpisah dari filter klien. */
const unfilledOnly = defineModel<boolean>('unfilledOnly', { default: false })
const filter = defineModel<PairingRowFilter>('filter', { default: () => ({}) })
const emit = defineEmits<{ select: [pairingId: string]; retry: [] }>()
const { t } = useI18n()

const visible = computed(() => filterPairingRows(props.rows, filter.value, toWibDate))

function options(key: 'aircraftTypeId' | 'baseAirportId', labelKey: 'aircraftType' | 'base') {
  const seen = new Map<string, string>()
  for (const row of props.rows) if (row[key]) seen.set(row[key], row[labelKey])
  return [...seen.entries()]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label))
}
const typeOptions = computed(() => options('aircraftTypeId', 'aircraftType'))
const baseOptions = computed(() => options('baseAirportId', 'base'))

function update(patch: Partial<PairingRowFilter>): void {
  filter.value = { ...filter.value, ...patch }
}
function percent(row: PairingRow): number {
  return row.required > 0 ? Math.round((row.filled / row.required) * 100) : 100
}
function rowClass(row: PairingRow): string | undefined {
  return row.id === props.selectedId ? 'row-selected' : undefined
}
</script>

<template>
  <div class="pairing-list">
    <div class="filters" role="group" :aria-label="t('rosterUi.list.filters')">
      <span class="check">
        <Checkbox v-model="unfilledOnly" binary input-id="filter-unfilled" />
        <label for="filter-unfilled">{{ t('rosterUi.list.unfilledOnly') }}</label>
      </span>
      <span class="check">
        <Checkbox
          :model-value="filter.problemsOnly ?? false"
          binary
          input-id="filter-problems"
          @update:model-value="update({ problemsOnly: $event })"
        />
        <label for="filter-problems">{{ t('rosterUi.list.problemsOnly') }}</label>
      </span>
      <!-- Label terlihat untuk setiap filter, sama dengan halaman audit (audit UI v1.1.1). -->
      <span class="filter-field">
        <label id="filter-type-label" for="filter-type">{{
          t('rosterUi.list.aircraftType')
        }}</label>
        <Select
          :model-value="filter.aircraftTypeId ?? null"
          input-id="filter-type"
          aria-labelledby="filter-type-label"
          :options="typeOptions"
          option-label="label"
          option-value="value"
          show-clear
          :placeholder="t('rosterUi.list.all')"
          @update:model-value="update({ aircraftTypeId: $event })"
        />
      </span>
      <span class="filter-field">
        <label id="filter-base-label" for="filter-base">{{ t('rosterUi.list.base') }}</label>
        <Select
          :model-value="filter.baseAirportId ?? null"
          input-id="filter-base"
          aria-labelledby="filter-base-label"
          :options="baseOptions"
          option-label="label"
          option-value="value"
          show-clear
          :placeholder="t('rosterUi.list.all')"
          @update:model-value="update({ baseAirportId: $event })"
        />
      </span>
      <span class="filter-field">
        <label for="filter-from">{{ t('rosterUi.list.fromDate') }}</label>
        <DateField
          id="filter-from"
          :model-value="filter.fromDate ?? ''"
          @update:model-value="update({ fromDate: $event || null })"
        />
      </span>
      <span class="filter-field">
        <label for="filter-to">{{ t('rosterUi.list.toDate') }}</label>
        <DateField
          id="filter-to"
          :model-value="filter.toDate ?? ''"
          @update:model-value="update({ toDate: $event || null })"
        />
      </span>
    </div>
    <PagedTable
      :value="visible"
      :label="t('rosterUi.list.tableLabel')"
      :loading="loading"
      :error="error"
      :rows="50"
      :row-class="rowClass"
      selectable
      :empty-text="t('rosterUi.list.empty')"
      @select="emit('select', $event.id)"
      @retry="emit('retry')"
    >
      <Column :header="t('rosterUi.list.code')">
        <template #body="{ data }">
          <button type="button" class="code" @click.stop="emit('select', data.id)">
            {{ data.code }}
          </button>
        </template>
      </Column>
      <Column :header="t('rosterUi.list.date')">
        <template #body="{ data }">
          <TimeText v-if="data.spanStart" :value="data.spanStart" mode="datetime" />
        </template>
      </Column>
      <Column field="route" :header="t('rosterUi.list.route')" />
      <Column field="aircraftType" :header="t('rosterUi.list.aircraftType')" />
      <Column field="base" :header="t('rosterUi.list.base')" />
      <Column :header="t('rosterUi.list.slots')">
        <template #body="{ data }">
          <span class="slots" :class="{ warn: data.unfilled }">
            <span class="bar" aria-hidden="true"
              ><span class="fill" :style="{ width: `${percent(data)}%` }"
            /></span>
            <span class="tabular">{{
              t('rosterUi.list.slotsValue', { filled: data.filled, required: data.required })
            }}</span>
          </span>
        </template>
      </Column>
      <Column :header="t('rosterUi.list.violations')">
        <template #body="{ data }">
          <span class="counts tabular">
            <span v-if="data.errors" class="err">{{
              t('rosterUi.list.errorsShort', { n: data.errors })
            }}</span>
            <span v-if="data.warnings" class="warn-text">{{
              t('rosterUi.list.warningsShort', { n: data.warnings })
            }}</span>
            <span v-if="!data.errors && !data.warnings" class="muted">–</span>
          </span>
        </template>
      </Column>
    </PagedTable>
  </div>
</template>

<style scoped>
.pairing-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3);
}

.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: var(--space-3);
}

.check {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.5rem;
  font-size: var(--text-sm);
}

.code {
  padding: 0;
  border: 0;
  background: none;
  color: var(--c-primary);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.slots {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.bar {
  width: 3rem;
  height: 6px;
  border-radius: 3px;
  background: var(--c-neutral-bg);
  overflow: hidden;
}

.fill {
  display: block;
  height: 100%;
  background: var(--c-success);
}

.slots.warn .fill {
  background: var(--c-warning);
}

.slots.warn {
  color: var(--c-warning-text);
}

.counts {
  display: inline-flex;
  gap: var(--space-2);
}

.err {
  color: var(--c-error-text);
  font-weight: 600;
}

.warn-text {
  color: var(--c-warning-text);
}

.muted {
  color: var(--c-text-muted);
}

:deep(.row-selected) {
  outline: 2px solid var(--c-primary);
  outline-offset: -2px;
}
</style>
