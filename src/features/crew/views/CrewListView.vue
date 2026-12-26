<script setup lang="ts">
import Button from 'primevue/button'
import Column from 'primevue/column'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import type { CrewMemberResponse, CrewQuery } from '@/api/types'
import EmptyState from '@/shared/components/EmptyState.vue'
import PagedTable from '@/shared/components/PagedTable.vue'
import StatusBadge from '@/shared/components/StatusBadge.vue'
import { usePermissions } from '@/shared/composables/usePermissions'
import { useReferenceOptions } from '@/shared/composables/useReferenceData'
import { useRouteFilters } from '@/shared/composables/useRouteFilters'
import { POSITION_LABEL_KEYS, positionLabelKey } from '@/shared/util/domainLabels'
import CrewFormDialog from '../components/CrewFormDialog.vue'
import {
  CREW_STATUSES,
  CREW_STATUS_LABEL_KEYS,
  ROLE_GROUPS,
  ROLE_GROUP_LABEL_KEYS,
  positionsFor,
} from '../model/crewRules'
import { useCrewList } from '../queries/useCrew'

/**
 * Daftar kru (PRD frontend 13): filter status, kelompok, posisi, dan pencarian nama atau nomor
 * pegawai disimpan di URL. Tambah kru hanya untuk ADMIN.
 */
const PAGE_SIZE = 20
const ALL = 'ALL'
const { t } = useI18n()
const router = useRouter()
const { can } = usePermissions()
const refData = useReferenceOptions()
const filters = useRouteFilters()
const status = filters.param('status', { fallback: ALL, allowed: [ALL, ...CREW_STATUSES] })
const group = filters.param('group', { fallback: ALL, allowed: [ALL, ...ROLE_GROUPS] })
const position = filters.param('position', { fallback: ALL, allowed: [ALL, ...positionsFor(null)] })
const q = filters.param('q')
const search = ref(q.value)
let searchTimer: ReturnType<typeof setTimeout> | undefined
watch(search, (value) => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => (q.value = value.trim()), 300)
})

const query = computed<CrewQuery>(() => ({
  status: status.value === ALL ? undefined : (status.value as CrewQuery['status']),
  roleGroup: group.value === ALL ? undefined : (group.value as CrewQuery['roleGroup']),
  position: position.value === ALL ? undefined : (position.value as CrewQuery['position']),
  q: q.value || undefined,
  page: filters.page.value,
  size: PAGE_SIZE,
  sort: 'employeeNo,asc',
}))
const list = useCrewList(query)
const rows = computed(() => list.data.value?.content ?? [])
const total = computed(() => list.data.value?.page?.totalElements ?? 0)

const statusOptions = computed(() => [
  { value: ALL, label: t('crew.allStatuses') },
  ...CREW_STATUSES.map((value) => ({ value, label: t(CREW_STATUS_LABEL_KEYS[value]) })),
])
const groupOptions = computed(() => [
  { value: ALL, label: t('crew.allGroups') },
  ...ROLE_GROUPS.map((value) => ({ value, label: t(ROLE_GROUP_LABEL_KEYS[value]) })),
])
const positionOptions = computed(() => [
  { value: ALL, label: t('crew.allPositions') },
  ...positionsFor(group.value === ALL ? null : (group.value as CrewQuery['roleGroup'])).map(
    (value) => ({ value, label: t(POSITION_LABEL_KEYS[value]) }),
  ),
])

function positionLabel(value: string | undefined): string {
  const key = positionLabelKey(value)
  return key ? t(key) : ''
}
function groupLabel(value: CrewMemberResponse['roleGroup']): string {
  return value ? t(ROLE_GROUP_LABEL_KEYS[value]) : ''
}
function open(row: CrewMemberResponse): void {
  if (row.id) void router.push({ name: 'crew-detail', params: { crewId: row.id } })
}

const createOpen = ref(false)
</script>

<template>
  <section class="list-page">
    <header class="list-page-head">
      <h1 tabindex="-1" data-page-heading>{{ t('pages.crew') }}</h1>
      <Button
        v-if="can('editCrewData')"
        :label="t('crew.add')"
        icon="pi pi-plus"
        @click="createOpen = true"
      />
    </header>
    <div class="list-filters">
      <div class="filter-field">
        <label for="crew-search">{{ t('crew.search') }}</label>
        <InputText id="crew-search" v-model="search" type="search" />
      </div>
      <span class="filter-field">
        <label id="crew-filter-status-label" for="crew-filter-status">{{
          t('crew.statusFilter')
        }}</label>
        <Select
          v-model="status"
          input-id="crew-filter-status"
          aria-labelledby="crew-filter-status-label"
          :options="statusOptions"
          option-label="label"
          option-value="value"
        />
      </span>
      <span class="filter-field">
        <label id="crew-filter-group-label" for="crew-filter-group">{{
          t('crew.groupFilter')
        }}</label>
        <Select
          v-model="group"
          input-id="crew-filter-group"
          aria-labelledby="crew-filter-group-label"
          :options="groupOptions"
          option-label="label"
          option-value="value"
        />
      </span>
      <span class="filter-field">
        <label id="crew-filter-position-label" for="crew-filter-position">{{
          t('crew.positionFilter')
        }}</label>
        <Select
          v-model="position"
          input-id="crew-filter-position"
          aria-labelledby="crew-filter-position-label"
          :options="positionOptions"
          option-label="label"
          option-value="value"
        />
      </span>
    </div>
    <PagedTable
      :value="rows"
      :label="t('crew.tableLabel')"
      :loading="list.isFetching.value"
      :error="list.error.value"
      lazy
      selectable
      :rows="PAGE_SIZE"
      :first="filters.page.value * PAGE_SIZE"
      :total-records="total"
      @page="filters.setPage($event.page)"
      @select="open"
      @retry="list.refetch()"
    >
      <Column :header="t('crew.employeeNo')">
        <template #body="{ data }">
          <RouterLink
            class="row-link"
            :to="{ name: 'crew-detail', params: { crewId: data.id } }"
            @click.stop
          >
            {{ data.employeeNo }}
          </RouterLink>
        </template>
      </Column>
      <Column field="fullName" :header="t('crew.fullName')" />
      <Column :header="t('crew.group')">
        <template #body="{ data }">{{ groupLabel(data.roleGroup) }}</template>
      </Column>
      <Column :header="t('crew.position')">
        <template #body="{ data }">{{ positionLabel(data.position) }}</template>
      </Column>
      <Column :header="t('crew.base')">
        <template #body="{ data }">{{ refData.airportCode(data.baseAirportId) }}</template>
      </Column>
      <Column :header="t('crew.statusLabel')">
        <template #body="{ data }"><StatusBadge kind="crew" :value="data.status" /></template>
      </Column>
      <template #empty>
        <EmptyState :title="t('crew.empty')" :body="t('crew.emptyBody')" />
      </template>
    </PagedTable>
    <CrewFormDialog v-model:visible="createOpen" @saved="open" />
  </section>
</template>
