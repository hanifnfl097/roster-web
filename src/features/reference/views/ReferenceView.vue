<script setup lang="ts">
import Button from 'primevue/button'
import Column from 'primevue/column'
import InputText from 'primevue/inputtext'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import TabPanel from 'primevue/tabpanel'
import TabPanels from 'primevue/tabpanels'
import Tabs from 'primevue/tabs'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import type { AircraftTypeResponse, AirportResponse } from '@/api/types'
import EmptyState from '@/shared/components/EmptyState.vue'
import PagedTable from '@/shared/components/PagedTable.vue'
import { usePermissions } from '@/shared/composables/usePermissions'
import { useRouteFilters } from '@/shared/composables/useRouteFilters'
import { positionLabelKey } from '@/shared/util/domainLabels'
import AircraftTypeFormDialog from '../components/AircraftTypeFormDialog.vue'
import AirportFormDialog from '../components/AirportFormDialog.vue'
import ComplementDialog from '../components/ComplementDialog.vue'
import { useAircraftTypePage, useAirportPage } from '../queries/useReference'

/**
 * Referensi (PRD frontend 13): tab Bandara dan Tipe pesawat. ADMIN menambah dan mengubah;
 * peran lain hanya membaca.
 */
const PAGE_SIZE = 20
const TABS = ['airports', 'types'] as const
type ReferenceTab = (typeof TABS)[number]
const { t } = useI18n()
const { can } = usePermissions()
const filters = useRouteFilters()
const tabParam = filters.param('tab', { fallback: 'airports', allowed: TABS })
const tab = computed<ReferenceTab>({
  get: () => tabParam.value as ReferenceTab,
  set: (value) => (tabParam.value = value),
})
const q = filters.param('q')
const search = ref(q.value)
let timer: ReturnType<typeof setTimeout> | undefined
watch(search, (value) => {
  clearTimeout(timer)
  timer = setTimeout(() => (q.value = value.trim()), 300)
})
const editable = computed(() => can('editReference'))

const airports = useAirportPage(() => ({
  q: q.value || undefined,
  page: tab.value === 'airports' ? filters.page.value : 0,
  size: PAGE_SIZE,
  sort: 'iataCode,asc',
}))
const types = useAircraftTypePage(() => ({
  page: tab.value === 'types' ? filters.page.value : 0,
  size: PAGE_SIZE,
  sort: 'code,asc',
}))

const airportOpen = ref(false)
const editingAirport = ref<AirportResponse | null>(null)
function openAirport(row: AirportResponse | null): void {
  editingAirport.value = row
  airportOpen.value = true
}
const typeOpen = ref(false)
const editingType = ref<AircraftTypeResponse | null>(null)
function openType(row: AircraftTypeResponse | null): void {
  editingType.value = row
  typeOpen.value = true
}
const complementOpen = ref(false)
const complementType = ref<AircraftTypeResponse | null>(null)
function openComplement(row: AircraftTypeResponse): void {
  complementType.value = row
  complementOpen.value = true
}
function positionLabel(value: string | undefined): string {
  const key = positionLabelKey(value)
  return key ? t(key) : ''
}
</script>

<template>
  <section class="list-page">
    <header class="list-page-head">
      <h1 tabindex="-1" data-page-heading>{{ t('pages.reference') }}</h1>
    </header>
    <Tabs v-model:value="tab">
      <TabList :aria-label="t('reference.tabsLabel')">
        <Tab value="airports">{{ t('reference.airports') }}</Tab>
        <Tab value="types">{{ t('reference.aircraftTypes') }}</Tab>
      </TabList>
      <TabPanels>
        <TabPanel value="airports">
          <div class="panel">
            <div class="list-filters">
              <div class="filter-field">
                <label for="airport-search">{{ t('reference.searchAirport') }}</label>
                <InputText id="airport-search" v-model="search" type="search" />
              </div>
              <Button
                v-if="editable"
                :label="t('reference.addAirport')"
                icon="pi pi-plus"
                @click="openAirport(null)"
              />
            </div>
            <PagedTable
              :value="airports.data.value?.content ?? []"
              :label="t('reference.airportsLabel')"
              :loading="airports.isFetching.value"
              :error="airports.error.value"
              lazy
              :rows="PAGE_SIZE"
              :first="filters.page.value * PAGE_SIZE"
              :total-records="airports.data.value?.page?.totalElements ?? 0"
              @page="filters.setPage($event.page)"
              @retry="airports.refetch()"
            >
              <Column field="iataCode" :header="t('reference.iata')" />
              <Column field="icaoCode" :header="t('reference.icao')" />
              <Column field="name" :header="t('reference.airportName')" />
              <Column field="city" :header="t('reference.city')" />
              <Column field="timezone" :header="t('reference.timezone')" />
              <Column v-if="editable" :header="t('reference.actions')">
                <template #body="{ data }">
                  <Button
                    :label="t('reference.edit')"
                    :aria-label="t('reference.editAirportFor', { code: data.iataCode })"
                    text
                    size="small"
                    @click="openAirport(data)"
                  />
                </template>
              </Column>
              <template #empty><EmptyState :title="t('reference.airportsEmpty')" /></template>
            </PagedTable>
          </div>
        </TabPanel>
        <TabPanel value="types">
          <div class="panel">
            <div v-if="editable" class="list-filters">
              <Button :label="t('reference.addType')" icon="pi pi-plus" @click="openType(null)" />
            </div>
            <PagedTable
              :value="types.data.value?.content ?? []"
              :label="t('reference.typesLabel')"
              :loading="types.isFetching.value"
              :error="types.error.value"
              lazy
              :rows="PAGE_SIZE"
              :first="filters.page.value * PAGE_SIZE"
              :total-records="types.data.value?.page?.totalElements ?? 0"
              @page="filters.setPage($event.page)"
              @retry="types.refetch()"
            >
              <Column field="code" :header="t('reference.typeCode')" />
              <Column field="name" :header="t('reference.typeName')" />
              <Column :header="t('reference.complement')">
                <template #body="{ data }">
                  <ul class="chips" :aria-label="t('reference.complementOf', { code: data.code })">
                    <li v-for="item in data.complements ?? []" :key="item.position" class="chip">
                      {{ positionLabel(item.position) }} × {{ item.requiredCount }}
                    </li>
                  </ul>
                </template>
              </Column>
              <Column v-if="editable" :header="t('reference.actions')">
                <template #body="{ data }">
                  <div class="actions">
                    <Button
                      :label="t('reference.edit')"
                      :aria-label="t('reference.editTypeFor', { code: data.code })"
                      text
                      size="small"
                      @click="openType(data)"
                    />
                    <Button
                      :label="t('reference.editComplement')"
                      :aria-label="t('reference.editComplementFor', { code: data.code })"
                      text
                      size="small"
                      @click="openComplement(data)"
                    />
                  </div>
                </template>
              </Column>
              <template #empty><EmptyState :title="t('reference.typesEmpty')" /></template>
            </PagedTable>
          </div>
        </TabPanel>
      </TabPanels>
    </Tabs>
    <AirportFormDialog
      v-model:visible="airportOpen"
      :airport="editingAirport"
      @reload="airports.refetch()"
    />
    <AircraftTypeFormDialog
      v-model:visible="typeOpen"
      :aircraft-type="editingType"
      @reload="types.refetch()"
    />
    <ComplementDialog
      v-model:visible="complementOpen"
      :aircraft-type="complementType"
      @reload="types.refetch()"
    />
  </section>
</template>

<style scoped>
.panel {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3);
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}

.chip {
  padding: 0 var(--space-2);
  border: 1px solid var(--c-border);
  border-radius: var(--radius);
  font-size: var(--text-xs);
  line-height: 1.5rem;
  white-space: nowrap;
}

.actions {
  display: flex;
  gap: var(--space-1);
}
</style>
