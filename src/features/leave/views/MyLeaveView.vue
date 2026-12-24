<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'
import Button from 'primevue/button'
import Column from 'primevue/column'
import Paginator from 'primevue/paginator'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { ApiError } from '@/api/errors'
import type { LeaveRequestResponse, LeaveStatus } from '@/api/types'
import ConfirmDialog from '@/shared/components/ConfirmDialog.vue'
import DateText from '@/shared/components/DateText.vue'
import EmptyState from '@/shared/components/EmptyState.vue'
import ErrorState from '@/shared/components/ErrorState.vue'
import LoadingSkeleton from '@/shared/components/LoadingSkeleton.vue'
import PagedTable from '@/shared/components/PagedTable.vue'
import StatusBadge from '@/shared/components/StatusBadge.vue'
import { useNotify } from '@/shared/composables/useNotify'
import { usePermissions } from '@/shared/composables/usePermissions'
import { absenceLabelKey } from '@/shared/util/domainLabels'
import LeaveRequestDialog from '../components/LeaveRequestDialog.vue'
import LeaveStatusFilter from '../components/LeaveStatusFilter.vue'
import { canCancelLeave } from '../model/leaveRules'
import { useLeaveList, useLeaveMutations } from '../queries/useLeave'

const PAGE_SIZE = 20
const STATUSES: readonly string[] = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED']

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const notify = useNotify()
const { can, actor } = usePermissions()
const wide = useMediaQuery('(min-width: 768px)')
const { cancel } = useLeaveMutations()

const page = computed(() => {
  const raw = Number(route.query.page)
  return Number.isInteger(raw) && raw >= 0 ? raw : 0
})
const status = computed<LeaveStatus | null>({
  get: () => {
    const value = route.query.status
    return typeof value === 'string' && STATUSES.includes(value) ? (value as LeaveStatus) : null
  },
  set: (value) =>
    void router.replace({ query: { ...route.query, status: value ?? undefined, page: undefined } }),
})
const filters = computed(() => ({
  status: status.value ?? undefined,
  page: page.value,
  size: PAGE_SIZE,
  sort: 'createdAt,desc',
}))
const list = useLeaveList(filters)
const rows = computed(() => list.data.value?.content ?? [])
const total = computed(() => list.data.value?.page?.totalElements ?? 0)

const requesting = ref(false)
const cancelling = ref<LeaveRequestResponse | null>(null)
const confirmCancel = computed({
  get: () => cancelling.value !== null,
  set: (open) => {
    if (!open) cancelling.value = null
  },
})

function typeLabel(type: string | null | undefined): string {
  const key = absenceLabelKey(type)
  return key ? t(key) : ''
}

function onPage(event: { page: number }): void {
  void router.replace({ query: { ...route.query, page: event.page || undefined } })
}

async function doCancel(): Promise<void> {
  const target = cancelling.value
  if (!target?.id) return
  try {
    await cancel.mutateAsync(target.id)
    notify.success(t('leave.cancelled'))
  } catch (error) {
    if (!(error instanceof ApiError)) throw error
    notify.error(error)
    await list.refetch()
  } finally {
    cancelling.value = null
  }
}
</script>

<template>
  <section class="page">
    <header class="page-head">
      <h1 tabindex="-1" data-page-heading>{{ t('pages.meLeave') }}</h1>
      <Button
        v-if="can('requestLeave')"
        :label="t('leave.request')"
        icon="pi pi-plus"
        @click="requesting = true"
      />
    </header>
    <div class="toolbar">
      <LeaveStatusFilter v-model="status" />
    </div>

    <PagedTable
      v-if="wide"
      :value="rows"
      :label="t('leave.myTableLabel')"
      :loading="list.isFetching.value"
      :error="list.error.value"
      lazy
      :rows="PAGE_SIZE"
      :first="page * PAGE_SIZE"
      :total-records="total"
      @page="onPage"
      @retry="list.refetch()"
    >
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
        <template #body="{ data }">
          <StatusBadge kind="leave" :value="data.status" />
          <p v-if="data.decisionNote" class="note">{{ data.decisionNote }}</p>
        </template>
      </Column>
      <Column field="reason" :header="t('leave.reason')" />
      <Column :header="t('leave.createdAt')">
        <template #body="{ data }"
          ><DateText v-if="data.createdAt" :value="data.createdAt"
        /></template>
      </Column>
      <Column :header="t('leave.actions')">
        <template #body="{ data }">
          <Button
            v-if="canCancelLeave(data, actor)"
            :label="t('leave.cancel')"
            severity="secondary"
            size="small"
            outlined
            @click="cancelling = data"
          />
        </template>
      </Column>
      <template #empty>
        <EmptyState :title="t('leave.empty')" :body="t('leave.emptyBody')" />
      </template>
    </PagedTable>

    <template v-else>
      <ErrorState v-if="list.error.value" :error="list.error.value" @retry="list.refetch()" />
      <LoadingSkeleton v-else-if="list.isPending.value" :rows="3" />
      <EmptyState
        v-else-if="rows.length === 0"
        :title="t('leave.empty')"
        :body="t('leave.emptyBody')"
      />
      <ul v-else class="cards">
        <li v-for="item in rows" :key="item.id" class="card" data-testid="leave-card">
          <div class="card-head">
            <strong>{{ typeLabel(item.type) }}</strong>
            <StatusBadge kind="leave" :value="item.status" />
          </div>
          <p class="range">
            <DateText v-if="item.startDate" :value="item.startDate" /> –
            <DateText v-if="item.endDate" :value="item.endDate" />
          </p>
          <p v-if="item.reason" class="muted">{{ item.reason }}</p>
          <p v-if="item.decisionNote" class="note">{{ item.decisionNote }}</p>
          <Button
            v-if="canCancelLeave(item, actor)"
            :label="t('leave.cancel')"
            severity="secondary"
            size="small"
            outlined
            @click="cancelling = item"
          />
        </li>
      </ul>
      <Paginator
        v-if="total > PAGE_SIZE"
        :rows="PAGE_SIZE"
        :first="page * PAGE_SIZE"
        :total-records="total"
        template="PrevPageLink CurrentPageReport NextPageLink"
        current-page-report-template="{currentPage} / {totalPages}"
        @page="onPage"
      />
    </template>

    <LeaveRequestDialog v-model:visible="requesting" />
    <ConfirmDialog
      v-model:visible="confirmCancel"
      :title="t('leave.cancelTitle')"
      :confirm-label="t('leave.cancelConfirm')"
      :loading="cancel.isPending.value"
      danger
      @confirm="doCancel"
    >
      <p>{{ t('leave.cancelBody') }}</p>
    </ConfirmDialog>
  </section>
</template>

<style scoped>
.page {
  display: grid;
  gap: var(--space-4);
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

.nowrap {
  white-space: nowrap;
}

.note {
  margin: var(--space-1) 0 0;
  font-size: var(--text-sm);
  color: var(--c-text-muted);
}

.cards {
  display: grid;
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.card {
  display: grid;
  gap: var(--space-2);
  justify-items: start;
  min-width: 0;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--c-border);
  border-radius: var(--radius);
  background: var(--c-surface);
}

.card-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--space-2);
  width: 100%;
}

.card p {
  margin: 0;
  overflow-wrap: anywhere;
}

.muted {
  color: var(--c-text-muted);
}
</style>
