<script setup lang="ts">
import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import Button from 'primevue/button'
import Column from 'primevue/column'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import type { PeriodResponse } from '@/api/types'
import DateText from '@/shared/components/DateText.vue'
import EmptyState from '@/shared/components/EmptyState.vue'
import PagedTable from '@/shared/components/PagedTable.vue'
import StatusBadge from '@/shared/components/StatusBadge.vue'
import { useApis } from '@/shared/composables/useApis'
import { usePermissions } from '@/shared/composables/usePermissions'
import { queryKeys } from '@/shared/query'
import CreatePeriodDialog from '../components/CreatePeriodDialog.vue'

const PAGE_SIZE = 20

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const { periods } = useApis()
const { can } = usePermissions()

const page = computed(() => {
  const raw = Number(route.query.page)
  return Number.isInteger(raw) && raw >= 0 ? raw : 0
})
const filters = computed(() => ({ page: page.value, size: PAGE_SIZE, sort: 'startDate,desc' }))
const query = useQuery({
  queryKey: computed(() => queryKeys.periods(filters.value)),
  queryFn: () => periods.list(filters.value),
  placeholderData: keepPreviousData,
})
const rows = computed(() => query.data.value?.content ?? [])
const total = computed(() => query.data.value?.page?.totalElements ?? 0)
const creating = ref(false)

function onPage(event: { page: number }): void {
  void router.replace({ query: { ...route.query, page: event.page || undefined } })
}

function openRoster(period: PeriodResponse): void {
  if (period.id) void router.push({ name: 'period-roster', params: { periodId: period.id } })
}
</script>

<template>
  <section class="page">
    <header class="page-head">
      <h1 tabindex="-1" data-page-heading>{{ t('pages.periods') }}</h1>
      <Button
        v-if="can('editPeriodFlightsPairings')"
        :label="t('periods.create')"
        icon="pi pi-plus"
        @click="creating = true"
      />
    </header>
    <PagedTable
      :value="rows"
      :label="t('periods.tableLabel')"
      :loading="query.isFetching.value"
      :error="query.error.value"
      lazy
      :rows="PAGE_SIZE"
      :first="page * PAGE_SIZE"
      :total-records="total"
      @page="onPage"
      @retry="query.refetch()"
    >
      <Column field="name" :header="t('periods.name')" />
      <Column :header="t('periods.range')">
        <template #body="{ data }">
          <span class="range">
            <DateText :value="data.startDate" /> – <DateText :value="data.endDate" />
          </span>
        </template>
      </Column>
      <Column :header="t('periods.status')">
        <template #body="{ data }"><StatusBadge kind="period" :value="data.status" /></template>
      </Column>
      <Column :header="t('periods.actions')">
        <template #body="{ data }">
          <RouterLink
            v-if="data.id"
            :to="{ name: 'period-roster', params: { periodId: data.id } }"
            class="link"
          >
            {{ t('periods.openRoster') }}
          </RouterLink>
        </template>
      </Column>
      <template #empty>
        <EmptyState :title="t('periods.empty')" :body="t('periods.emptyBody')" />
      </template>
    </PagedTable>
    <CreatePeriodDialog v-model:visible="creating" @created="openRoster" />
  </section>
</template>

<style scoped>
.page {
  display: grid;
  gap: var(--space-5);
}

.page-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
}

.page-head h1 {
  margin: 0;
}

.range {
  white-space: nowrap;
}

.link {
  color: var(--c-primary);
  font-weight: 600;
}
</style>
