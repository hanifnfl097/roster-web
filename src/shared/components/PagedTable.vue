<script setup lang="ts" generic="T extends object">
import DataTable, { type DataTablePageEvent, type DataTableSortEvent } from 'primevue/datatable'
import { useI18n } from 'vue-i18n'
import EmptyState from './EmptyState.vue'
import ErrorState from './ErrorState.vue'
import LoadingSkeleton from './LoadingSkeleton.vue'

/**
 * Pembungkus DataTable (PRD frontend 9): tiga keadaan wajib, paging dan urutan. Dengan
 * `lazy`, paging dan urutan dikirim ke server lewat event; tanpanya, tabel mem-page di klien.
 * Kolom ditulis pemanggil sebagai <Column> di slot bawaan.
 */
const props = withDefaults(
  defineProps<{
    value: readonly T[]
    label: string
    dataKey?: string
    loading?: boolean
    error?: unknown
    lazy?: boolean
    totalRecords?: number
    rows?: number
    first?: number
    emptyText?: string
    selectable?: boolean
    rowClass?: (row: T) => string | undefined
    /** Baris terbuka (kunci dataKey), dipakai bersama slot expansion. */
    expandedRows?: Record<string, boolean>
  }>(),
  {
    dataKey: 'id',
    loading: false,
    error: undefined,
    lazy: false,
    totalRecords: undefined,
    rows: 20,
    first: 0,
    emptyText: undefined,
    selectable: false,
    rowClass: undefined,
    expandedRows: undefined,
  },
)
const emit = defineEmits<{
  page: [event: { page: number; rows: number }]
  sort: [event: { field: string; order: 1 | -1 }]
  select: [row: T]
  retry: []
}>()
const { t } = useI18n()

function onPage(event: DataTablePageEvent): void {
  emit('page', { page: event.page, rows: event.rows })
}
function onSort(event: DataTableSortEvent): void {
  if (typeof event.sortField === 'string') {
    emit('sort', { field: event.sortField, order: event.sortOrder === -1 ? -1 : 1 })
  }
}
function onRowClick(event: { data: T }): void {
  if (props.selectable) emit('select', event.data)
}
defineSlots<{ default(): unknown; empty?(): unknown; expansion?(props: { data: T }): unknown }>()
</script>

<template>
  <ErrorState v-if="error && value.length === 0" :error="error" @retry="emit('retry')" />
  <LoadingSkeleton v-else-if="loading && value.length === 0" :rows="6" />
  <DataTable
    v-else
    :value="value as T[]"
    :data-key="dataKey"
    :lazy="lazy"
    :paginator="(totalRecords ?? value.length) > rows"
    :rows="rows"
    :first="first"
    :total-records="totalRecords ?? value.length"
    :loading="loading"
    :row-class="rowClass"
    :expanded-rows="expandedRows"
    :row-hover="selectable"
    :table-props="{ 'aria-label': label }"
    size="small"
    striped-rows
    :class="{ selectable }"
    @page="onPage"
    @sort="onSort"
    @row-click="onRowClick"
  >
    <slot />
    <template v-if="$slots.expansion" #expansion="{ data }">
      <slot name="expansion" :data="data as T" />
    </template>
    <template #empty>
      <slot name="empty">
        <EmptyState :title="emptyText ?? t('dialogs.tableEmpty')" />
      </slot>
    </template>
  </DataTable>
</template>

<style scoped>
.selectable :deep(tbody tr) {
  cursor: pointer;
}
</style>
