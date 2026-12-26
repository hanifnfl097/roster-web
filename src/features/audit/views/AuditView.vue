<script setup lang="ts">
import Button from 'primevue/button'
import Column from 'primevue/column'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import type { AuditEvent, AuditQuery } from '@/api/types'
import EmptyState from '@/shared/components/EmptyState.vue'
import PagedTable from '@/shared/components/PagedTable.vue'
import TimeText from '@/shared/components/TimeText.vue'
import DateField from '@/shared/components/DateField.vue'
import { usePeriodList } from '@/shared/composables/usePeriodList'
import { usePermissions } from '@/shared/composables/usePermissions'
import { useRouteFilters } from '@/shared/composables/useRouteFilters'
import AuditEventDetail from '../components/AuditEventDetail.vue'
import {
  actionLabelKey,
  AUDIT_ACTION_LABEL_KEYS,
  AUDIT_ACTIONS,
  auditReason,
  auditTarget,
  dateRangeToInstants,
  entityLabelKey,
  type AuditAction,
} from '../model/auditModel'
import { useAuditList } from '../queries/useAudit'

/**
 * Log audit (PRD frontend 16): SCHEDULER dan ADMIN, hanya baca. Filter periode, aksi, pelaku, dan
 * rentang tanggal tersimpan di URL. Baris dibuka untuk melihat before dan after.
 */
const PAGE_SIZE = 25
const ALL = 'ALL'
const DATE = /^\d{4}-\d{2}-\d{2}$/
const { t } = useI18n()
const { role } = usePermissions()
const periodList = usePeriodList()
const filters = useRouteFilters()
const period = filters.param('period', { fallback: ALL })
const action = filters.param('action', { fallback: ALL, allowed: [ALL, ...AUDIT_ACTIONS] })
const actor = filters.param('actor')
const from = filters.param('from', { pattern: DATE })
const to = filters.param('to', { pattern: DATE })
const ORDERS = ['newest', 'oldest'] as const
const order = filters.param('order', { fallback: 'newest', allowed: ORDERS })

const actorInput = ref(actor.value)
let actorTimer: ReturnType<typeof setTimeout> | undefined
watch(actorInput, (value) => {
  clearTimeout(actorTimer)
  actorTimer = setTimeout(() => (actor.value = value.trim()), 300)
})

const query = computed<AuditQuery>(() => ({
  periodId: period.value === ALL ? undefined : period.value,
  action: action.value === ALL ? undefined : (action.value as AuditAction),
  actor: actor.value || undefined,
  ...dateRangeToInstants(from.value, to.value),
  page: filters.page.value,
  size: PAGE_SIZE,
  // Backend v1.2.0 hanya menerima occurredAt (ADR 0002 butir 64). Bawaannya terbaru dulu, jadi
  // sort hanya dikirim untuk urutan terlama dulu.
  sort: order.value === 'oldest' ? 'occurredAt,asc' : undefined,
}))
const list = useAuditList(query)
const rows = computed(() => list.data.value?.content ?? [])

const periodOptions = computed(() => [
  { value: ALL, label: t('audit.allPeriods') },
  ...(periodList.data.value?.content ?? []).map((p) => ({
    value: p.id ?? '',
    label: p.name ?? '',
  })),
])
const actionOptions = computed(() => [
  { value: ALL, label: t('audit.allActions') },
  ...AUDIT_ACTIONS.map((value) => ({ value, label: t(AUDIT_ACTION_LABEL_KEYS[value]) })),
])

const orderOptions = computed(() => [
  { value: 'newest', label: t('audit.newest') },
  { value: 'oldest', label: t('audit.oldest') },
])

const expanded = ref<Record<string, boolean>>({})
watch(query, () => (expanded.value = {}))
function toggle(row: AuditEvent): void {
  if (!row.id) return
  const id = row.id
  expanded.value = expanded.value[id]
    ? Object.fromEntries(Object.entries(expanded.value).filter(([key]) => key !== id))
    : { ...expanded.value, [id]: true }
}
function isOpen(row: AuditEvent): boolean {
  return Boolean(row.id && expanded.value[row.id])
}
function label(key: string | null, fallback: string | undefined): string {
  return key ? t(key) : (fallback ?? '')
}
</script>

<template>
  <section class="list-page">
    <header class="list-page-head">
      <h1 tabindex="-1" data-page-heading>{{ t('pages.audit') }}</h1>
    </header>
    <p class="note">{{ t('audit.readOnly') }}</p>
    <div class="list-filters" role="group" :aria-label="t('audit.filters')">
      <span class="filter-field">
        <label id="audit-period-label" for="audit-period">{{ t('audit.period') }}</label>
        <Select
          v-model="period"
          input-id="audit-period"
          aria-labelledby="audit-period-label"
          :options="periodOptions"
          option-label="label"
          option-value="value"
        />
      </span>
      <span class="filter-field">
        <label id="audit-action-label" for="audit-action">{{ t('audit.actionFilter') }}</label>
        <Select
          v-model="action"
          input-id="audit-action"
          aria-labelledby="audit-action-label"
          :options="actionOptions"
          option-label="label"
          option-value="value"
          filter
          :pt="{ pcFilter: { root: { 'aria-label': t('audit.actionSearch') } } }"
        />
      </span>
      <span class="filter-field">
        <label for="audit-actor">{{ t('audit.actor') }}</label>
        <InputText id="audit-actor" v-model="actorInput" type="search" autocomplete="off" />
      </span>
      <span class="filter-field">
        <label for="audit-from">{{ t('audit.from') }}</label>
        <DateField id="audit-from" v-model="from" />
      </span>
      <span class="filter-field">
        <label for="audit-to">{{ t('audit.to') }}</label>
        <DateField id="audit-to" v-model="to" />
      </span>
      <span class="filter-field">
        <label id="audit-order-label" for="audit-order">{{ t('audit.order') }}</label>
        <Select
          v-model="order"
          input-id="audit-order"
          aria-labelledby="audit-order-label"
          :options="orderOptions"
          option-label="label"
          option-value="value"
        />
      </span>
    </div>
    <PagedTable
      :value="rows"
      :label="t('audit.tableLabel')"
      :loading="list.isFetching.value"
      :error="list.error.value"
      lazy
      :rows="PAGE_SIZE"
      :first="filters.page.value * PAGE_SIZE"
      :total-records="list.data.value?.page?.totalElements ?? 0"
      :expanded-rows="expanded"
      @page="filters.setPage($event.page)"
      @retry="list.refetch()"
    >
      <Column :header="t('audit.time')">
        <template #body="{ data }">
          <span class="nowrap"><TimeText :value="data.occurredAt" mode="datetime" /></span>
        </template>
      </Column>
      <Column :header="t('audit.actor')">
        <template #body="{ data }">{{ data.actorUsername ?? t('audit.system') }}</template>
      </Column>
      <Column :header="t('audit.actionColumn')">
        <template #body="{ data }">{{ label(actionLabelKey(data.action), data.action) }}</template>
      </Column>
      <Column :header="t('audit.object')">
        <template #body="{ data }">
          <RouterLink v-if="auditTarget(data, role)" :to="auditTarget(data, role) ?? ''">
            {{ label(entityLabelKey(data.entityType), data.entityType) }}
          </RouterLink>
          <span v-else>{{ label(entityLabelKey(data.entityType), data.entityType) }}</span>
        </template>
      </Column>
      <Column :header="t('audit.reason')">
        <template #body="{ data }">{{ auditReason(data.after) ?? '' }}</template>
      </Column>
      <Column :header="t('audit.details')">
        <template #body="{ data }">
          <Button
            :label="isOpen(data) ? t('audit.hide') : t('audit.show')"
            :aria-expanded="isOpen(data)"
            :aria-label="
              t(isOpen(data) ? 'audit.hideFor' : 'audit.showFor', {
                action: label(actionLabelKey(data.action), data.action),
              })
            "
            text
            size="small"
            @click="toggle(data)"
          />
        </template>
      </Column>
      <template #expansion="{ data }">
        <AuditEventDetail v-if="data.id" :event-id="data.id" />
      </template>
      <template #empty><EmptyState :title="t('audit.empty')" /></template>
    </PagedTable>
  </section>
</template>

<style scoped>
.note {
  margin: 0;
  color: var(--c-text-muted);
  font-size: var(--text-sm);
}
</style>
