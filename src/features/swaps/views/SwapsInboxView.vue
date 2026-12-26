<script setup lang="ts">
import Column from 'primevue/column'
import Drawer from 'primevue/drawer'
import Select from 'primevue/select'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import type { SwapRequestResponse, SwapStatus } from '@/api/types'
import EmptyState from '@/shared/components/EmptyState.vue'
import PagedTable from '@/shared/components/PagedTable.vue'
import StatusBadge from '@/shared/components/StatusBadge.vue'
import TimeText from '@/shared/components/TimeText.vue'
import { STATUS_LABELS } from '@/shared/util/statusLabels'
import SwapAssignmentText from '../components/SwapAssignmentText.vue'
import SwapDetailPanel from '../components/SwapDetailPanel.vue'
import { useSwapList } from '../queries/useSwaps'

/** Antrean tukar jadwal scheduler (PRD frontend 15), bawaan PENDING_SCHEDULER. */
const PAGE_SIZE = 20
const ALL = 'ALL'
const DEFAULT_STATUS = 'PENDING_SCHEDULER'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()

function queryString(name: string): string | null {
  const value = route.query[name]
  return typeof value === 'string' && value.length > 0 ? value : null
}
function patch(values: Record<string, string | number | null>): void {
  const next = Object.fromEntries(
    Object.entries({ ...route.query, ...values }).filter(
      ([, value]) => value != null && value !== '',
    ),
  )
  void router.replace({ query: next as Record<string, string> })
}

const page = computed(() => {
  const raw = Number(route.query.page)
  return Number.isInteger(raw) && raw >= 0 ? raw : 0
})
const status = computed<string>({
  get: () => {
    const value = queryString('status')
    return value === ALL || (value && value in STATUS_LABELS.swap) ? value : DEFAULT_STATUS
  },
  set: (value) => patch({ status: value === DEFAULT_STATUS ? null : value, page: null }),
})
const openId = computed<string | null>({
  get: () => queryString('open'),
  set: (value) => patch({ open: value }),
})
const drawerOpen = computed({
  get: () => openId.value !== null,
  set: (open) => {
    if (!open) openId.value = null
  },
})

const filters = computed(() => ({
  status: status.value === ALL ? undefined : (status.value as SwapStatus),
  page: page.value,
  size: PAGE_SIZE,
  sort: 'createdAt,asc',
}))
const list = useSwapList(filters)
const rows = computed(() => list.data.value?.content ?? [])
const total = computed(() => list.data.value?.page?.totalElements ?? 0)
const statusOptions = computed(() => [
  { value: ALL, label: t('swaps.allStatuses') },
  ...Object.entries(STATUS_LABELS.swap).map(([value, label]) => ({
    value,
    label: t(label.labelKey),
  })),
])

const party = (p: { employeeNo?: string; fullName?: string } | undefined) =>
  p ? `${p.employeeNo ?? ''} ${p.fullName ?? ''}`.trim() : t('swaps.unknownCrew')

function onPage(event: { page: number }): void {
  patch({ page: event.page || null })
}
function open(row: SwapRequestResponse): void {
  if (row.id) openId.value = row.id
}
</script>

<template>
  <section class="page">
    <header class="page-head">
      <h1 tabindex="-1" data-page-heading>{{ t('pages.swaps') }}</h1>
    </header>
    <div class="filters">
      <span class="filter-field">
        <label id="swap-inbox-status-label" for="swap-inbox-status">{{
          t('swaps.statusFilter')
        }}</label>
        <Select
          v-model="status"
          input-id="swap-inbox-status"
          aria-labelledby="swap-inbox-status-label"
          :options="statusOptions"
          option-label="label"
          option-value="value"
        />
      </span>
    </div>
    <PagedTable
      :value="rows"
      :label="t('swaps.inboxTableLabel')"
      :loading="list.isFetching.value"
      :error="list.error.value"
      lazy
      selectable
      :rows="PAGE_SIZE"
      :first="page * PAGE_SIZE"
      :total-records="total"
      @page="onPage"
      @select="open"
      @retry="list.refetch()"
    >
      <Column :header="t('swaps.requester')">
        <template #body="{ data }">
          <button type="button" class="row-link" @click.stop="open(data)">
            {{ party(data.requester) }}
          </button>
        </template>
      </Column>
      <Column :header="t('swaps.target')">
        <template #body="{ data }">{{ party(data.target) }}</template>
      </Column>
      <Column :header="t('swaps.assignments')">
        <template #body="{ data }">
          <div class="pair">
            <SwapAssignmentText
              :assignment="data.requesterAssignment"
              :empty-text="t('swaps.nothing')"
            />
            <span aria-hidden="true">⇄</span>
            <SwapAssignmentText
              :assignment="data.counterAssignment"
              :empty-text="t('swaps.nothing')"
            />
          </div>
        </template>
      </Column>
      <Column :header="t('swaps.status')">
        <template #body="{ data }"><StatusBadge kind="swap" :value="data.status" /></template>
      </Column>
      <Column :header="t('swaps.createdAt')">
        <template #body="{ data }">
          <TimeText v-if="data.createdAt" :value="data.createdAt" mode="datetime" />
        </template>
      </Column>
      <Column :header="t('swaps.expiresAt')">
        <template #body="{ data }">
          <TimeText v-if="data.expiresAt" :value="data.expiresAt" mode="datetime" />
        </template>
      </Column>
      <template #empty>
        <EmptyState :title="t('swaps.inboxEmpty')" :body="t('swaps.inboxEmptyBody')" />
      </template>
    </PagedTable>
    <Drawer
      v-model:visible="drawerOpen"
      position="right"
      :header="t('swaps.detailTitle')"
      class="detail-drawer"
    >
      <SwapDetailPanel v-if="openId" :key="openId" :swap-id="openId" />
    </Drawer>
  </section>
</template>

<style scoped>
.page {
  display: grid;
  gap: var(--space-4);
  min-width: 0;
}

.page-head h1 {
  margin: 0;
}

.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: var(--space-3);
}

.pair {
  display: grid;
  gap: var(--space-1);
}

.row-link {
  padding: 0;
  border: 0;
  background: none;
  color: var(--c-primary);
  font: inherit;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}

:global(.detail-drawer) {
  width: min(36rem, 100vw);
}
</style>
