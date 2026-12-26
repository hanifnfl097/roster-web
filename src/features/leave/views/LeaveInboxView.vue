<script setup lang="ts">
import Column from 'primevue/column'
import Drawer from 'primevue/drawer'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import type { LeaveRequestResponse, LeaveStatus } from '@/api/types'
import DateText from '@/shared/components/DateText.vue'
import EmptyState from '@/shared/components/EmptyState.vue'
import PagedTable from '@/shared/components/PagedTable.vue'
import StatusBadge from '@/shared/components/StatusBadge.vue'
import TimeText from '@/shared/components/TimeText.vue'
import { useCrewDirectory } from '@/shared/composables/useCrewDirectory'
import { absenceLabelKey } from '@/shared/util/domainLabels'
import { STATUS_LABELS } from '@/shared/util/statusLabels'
import LeaveDetailPanel from '../components/LeaveDetailPanel.vue'
import { useLeaveList } from '../queries/useLeave'

/**
 * Antrean cuti scheduler (PRD frontend 15): bawaan PENDING, yang menunggu paling lama di atas.
 * Filter tersimpan di query rute: status (ALL untuk semua), crew, from, to, page, open.
 */
const PAGE_SIZE = 20
const ALL = 'ALL'
const DATE = /^\d{4}-\d{2}-\d{2}$/

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const directory = useCrewDirectory()

function queryString(name: string): string | null {
  const value = route.query[name]
  return typeof value === 'string' && value.length > 0 ? value : null
}
function patch(values: Record<string, string | number | null | undefined>): void {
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
    return value === ALL || (value && value in STATUS_LABELS.leave) ? value : 'PENDING'
  },
  set: (value) => patch({ status: value === 'PENDING' ? null : value, page: null }),
})
const crewId = computed<string | null>({
  get: () => queryString('crew'),
  set: (value) => patch({ crew: value, page: null }),
})
const from = computed<string>({
  get: () => (DATE.test(queryString('from') ?? '') ? (queryString('from') ?? '') : ''),
  set: (value) => patch({ from: value, page: null }),
})
const to = computed<string>({
  get: () => (DATE.test(queryString('to') ?? '') ? (queryString('to') ?? '') : ''),
  set: (value) => patch({ to: value, page: null }),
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
  status: status.value === ALL ? undefined : (status.value as LeaveStatus),
  crewMemberId: crewId.value ?? undefined,
  from: from.value || undefined,
  to: to.value || undefined,
  page: page.value,
  size: PAGE_SIZE,
  sort: 'createdAt,asc',
}))
const list = useLeaveList(filters)
const rows = computed(() => list.data.value?.content ?? [])
const total = computed(() => list.data.value?.page?.totalElements ?? 0)

const statusOptions = computed(() => [
  { value: ALL, label: t('leave.allStatuses') },
  ...Object.entries(STATUS_LABELS.leave).map(([value, label]) => ({
    value,
    label: t(label.labelKey),
  })),
])
const crewOptions = computed(() =>
  (directory.query.data.value ?? []).map((c) => ({
    value: c.id ?? '',
    label: `${c.employeeNo ?? ''} ${c.fullName ?? ''}`.trim(),
  })),
)

function crewName(id: string | null | undefined): string {
  return directory.label(id) ?? t('leave.unknownCrew')
}
function typeLabel(type: string | null | undefined): string {
  const key = absenceLabelKey(type)
  return key ? t(key) : ''
}
const openCrew = computed(() =>
  crewName(rows.value.find((r) => r.id === openId.value)?.crewMemberId),
)

function onPage(event: { page: number }): void {
  patch({ page: event.page || null })
}
function open(row: LeaveRequestResponse): void {
  if (row.id) openId.value = row.id
}
</script>

<template>
  <section class="page">
    <header class="page-head">
      <h1 tabindex="-1" data-page-heading>{{ t('pages.leave') }}</h1>
    </header>
    <div class="filters">
      <span class="filter-field">
        <label id="leave-inbox-status-label" for="leave-inbox-status">{{
          t('leave.statusFilter')
        }}</label>
        <Select
          v-model="status"
          input-id="leave-inbox-status"
          aria-labelledby="leave-inbox-status-label"
          :options="statusOptions"
          option-label="label"
          option-value="value"
        />
      </span>
      <span class="filter-field">
        <label id="leave-inbox-crew-label" for="leave-inbox-crew">{{
          t('leave.crewFilter')
        }}</label>
        <Select
          v-model="crewId"
          input-id="leave-inbox-crew"
          aria-labelledby="leave-inbox-crew-label"
          :placeholder="t('leave.allCrew')"
          :options="crewOptions"
          option-label="label"
          option-value="value"
          :loading="directory.query.isPending.value"
          filter
          :pt="{ pcFilter: { root: { 'aria-label': t('leave.crewSearch') } } }"
          show-clear
        />
      </span>
      <div class="date">
        <label for="leave-inbox-from">{{ t('leave.from') }}</label>
        <InputText id="leave-inbox-from" v-model="from" type="date" />
      </div>
      <div class="date">
        <label for="leave-inbox-to">{{ t('leave.to') }}</label>
        <InputText id="leave-inbox-to" v-model="to" type="date" />
      </div>
    </div>
    <PagedTable
      :value="rows"
      :label="t('leave.inboxTableLabel')"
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
      <Column :header="t('leave.crew')">
        <template #body="{ data }">
          <button type="button" class="row-link" @click.stop="open(data)">
            {{ crewName(data.crewMemberId) }}
          </button>
        </template>
      </Column>
      <Column :header="t('leave.type')">
        <template #body="{ data }">{{ typeLabel(data.type) }}</template>
      </Column>
      <Column :header="t('leave.range')">
        <template #body="{ data }">
          <span class="nowrap">
            <DateText :value="data.startDate" /> – <DateText :value="data.endDate" />
          </span>
        </template>
      </Column>
      <Column :header="t('leave.status')">
        <template #body="{ data }"><StatusBadge kind="leave" :value="data.status" /></template>
      </Column>
      <Column :header="t('leave.createdAt')">
        <template #body="{ data }">
          <TimeText v-if="data.createdAt" :value="data.createdAt" mode="datetime" />
        </template>
      </Column>
      <template #empty>
        <EmptyState :title="t('leave.inboxEmpty')" :body="t('leave.inboxEmptyBody')" />
      </template>
    </PagedTable>

    <Drawer
      v-model:visible="drawerOpen"
      position="right"
      :header="t('leave.detailTitle')"
      class="detail-drawer"
    >
      <LeaveDetailPanel v-if="openId" :key="openId" :leave-id="openId" :crew-label="openCrew" />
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

.date {
  display: grid;
  gap: var(--space-1);
  font-size: var(--text-sm);
}

.nowrap {
  white-space: nowrap;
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
  width: min(32rem, 100vw);
}
</style>
