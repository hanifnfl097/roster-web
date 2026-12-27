<script setup lang="ts">
import Button from 'primevue/button'
import Drawer from 'primevue/drawer'
import Message from 'primevue/message'
import SelectButton from 'primevue/selectbutton'
import { useQueryClient } from '@tanstack/vue-query'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter, type LocationQueryRaw } from 'vue-router'
import type { Severity, Violation } from '@/api/types'
import ErrorState from '@/shared/components/ErrorState.vue'
import LoadingSkeleton from '@/shared/components/LoadingSkeleton.vue'
import ViolationList from '@/shared/components/ViolationList.vue'
import { useNotify } from '@/shared/composables/useNotify'
import { usePermissions } from '@/shared/composables/usePermissions'
import { queryKeys } from '@/shared/query'
import { isUuid } from '@/shared/util/uuid'
import { eachDayWib, lastDayTouchedWib, toWibDate } from '@/shared/util/time'
import CollaboratorBanner from '../components/CollaboratorBanner.vue'
import CrewBoard from '../components/CrewBoard.vue'
import PairingBuilderDialog from '../components/PairingBuilderDialog.vue'
import PairingList from '../components/PairingList.vue'
import PairingPanel from '../components/PairingPanel.vue'
import PeriodHeader from '../components/PeriodHeader.vue'
import { buildBoardMatrix } from '../model/buildBoardMatrix'
import { buildPairingRows, indexById, type PairingRowFilter } from '../model/pairingRows'
import {
  useActiveCrew,
  useAircraftTypes,
  useAirports,
  useDownloadRosterCsv,
  usePeriod,
  usePeriodAbsences,
  usePeriodAssignments,
  usePeriodFlights,
  usePeriodPairings,
  usePeriodSummary,
  usePeriodViolations,
} from '../queries/useRosterQueries'

const props = withDefaults(defineProps<{ periodId: string; solverEnabled?: boolean }>(), {
  solverEnabled: false,
})
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const client = useQueryClient()

// Keadaan di URL (PRD frontend 8); nilai tidak valid dibuang diam-diam.
const view = computed<'list' | 'board'>(() => (route.query.view === 'board' ? 'board' : 'list'))
const selectedPairing = computed(() => {
  const value = route.query.pairing
  return typeof value === 'string' && isUuid(value) ? value : null
})
const highlightedCrew = computed(() => {
  const value = route.query.crew
  return typeof value === 'string' && isUuid(value) ? value : null
})

function setQuery(patch: LocationQueryRaw, mode: 'push' | 'replace' = 'replace'): void {
  const query = Object.fromEntries(
    Object.entries({ ...route.query, ...patch }).filter(([, value]) => value != null),
  )
  void router[mode]({ query })
}

const period = usePeriod(() => props.periodId)
const notify = useNotify()
const downloadCsv = useDownloadRosterCsv()

async function downloadRosterCsv(): Promise<void> {
  const { startDate, endDate } = period.data.value ?? {}
  if (!startDate || !endDate) return
  try {
    await downloadCsv.mutateAsync({ id: props.periodId, startDate, endDate })
  } catch (error) {
    notify.error(error)
  }
}
const summary = usePeriodSummary(() => props.periodId)
const violations = usePeriodViolations(() => props.periodId)
const unfilledOnly = ref(false)
const listFilter = ref<PairingRowFilter>({})
const pairings = usePeriodPairings(() => props.periodId, unfilledOnly)
const flights = usePeriodFlights(() => props.periodId)
const airports = useAirports()
const aircraftTypes = useAircraftTypes()

const isBoard = computed(() => view.value === 'board')
const assignments = usePeriodAssignments(() => props.periodId, isBoard)
const crew = useActiveCrew(isBoard)
const days = computed(() => {
  const p = period.data.value
  return p?.startDate && p.endDate ? eachDayWib(p.startDate, p.endDate) : []
})
const crewIds = computed(() => (crew.data.value ?? []).flatMap((c) => (c.id ? [c.id] : [])))
const absences = usePeriodAbsences(
  () => props.periodId,
  crewIds,
  () => ({ from: period.data.value?.startDate, to: period.data.value?.endDate }),
  isBoard,
)

const allViolations = computed<Violation[]>(() => violations.data.value?.violations ?? [])

const rows = computed(() =>
  buildPairingRows(pairings.data.value ?? [], allViolations.value, {
    flights: indexById(flights.data.value ?? []),
    airports: indexById(airports.data.value ?? []),
    aircraftTypes: indexById(aircraftTypes.data.value ?? []),
  }),
)

// Kode pairing untuk sel papan diambil dari daftar pairing lengkap (tanpa filter unfilled).
const allPairings = usePeriodPairings(() => props.periodId, false)
const boardGroups = computed(() =>
  buildBoardMatrix({
    days: days.value,
    crew: crew.data.value ?? [],
    assignments: assignments.data.value ?? [],
    pairingCodes: new Map(
      (allPairings.data.value ?? []).flatMap((p) => (p.id ? [[p.id, p.code ?? '']] : [])),
    ),
    absences: absences.data.value ?? new Map(),
    violations: allViolations.value,
    touchedDays: (start, end) => ({ first: toWibDate(start), last: lastDayTouchedWib(end) }),
  }),
)

const viewOptions = computed(() => [
  { value: 'board', label: t('rosterUi.view.board') },
  { value: 'list', label: t('rosterUi.view.list') },
])

// Panel pelanggaran periode (filter dikirim ke API agar jumlahnya sama dengan yang difilter).
const violationsOpen = ref(false)
const violationSeverity = ref<Severity | null>(null)
const drawerViolations = usePeriodViolations(
  () => props.periodId,
  computed(() => ({
    severity: violationSeverity.value ?? undefined,
    crewMemberId: highlightedCrew.value ?? undefined,
  })),
)
function openViolations(severity: Severity | null): void {
  violationSeverity.value = severity
  violationsOpen.value = true
}

function clearViolationFilter(): void {
  violationSeverity.value = null
  setQuery({ crew: undefined })
}

function selectPairing(pairingId: string): void {
  setQuery({ pairing: pairingId }, 'push')
}
/** Buat pairing dari tampilan Daftar: SCHEDULER dan ADMIN, hanya periode DRAFT (PRD frontend 13). */
const { can } = usePermissions()
const canCreatePairing = computed(
  () => can('editPeriodFlightsPairings') && period.data.value?.status === 'DRAFT',
)
const builderOpen = ref(false)
function onPairingCreated(saved: { id?: string }): void {
  if (saved.id) selectPairing(saved.id)
}
function closePanel(): void {
  setQuery({ pairing: undefined })
}
function selectCrew(crewId: string): void {
  setQuery({ crew: highlightedCrew.value === crewId ? undefined : crewId })
}
function onViolationSelect(violation: Violation): void {
  violationsOpen.value = false
  const pairingId = violation.pairingIds?.[0]
  setQuery(
    { pairing: pairingId ?? undefined, crew: violation.crew?.id ?? undefined },
    pairingId ? 'push' : 'replace',
  )
}

async function recheck(): Promise<void> {
  await Promise.all([
    client.invalidateQueries({ queryKey: queryKeys.violations(props.periodId).slice(0, 2) }),
    client.invalidateQueries({ queryKey: queryKeys.periodSummary(props.periodId) }),
  ])
}

const notEditable = computed(() => period.data.value?.status === 'ARCHIVED')
</script>

<template>
  <section class="page">
    <ErrorState v-if="period.error.value" :error="period.error.value" @retry="period.refetch()" />
    <LoadingSkeleton v-else-if="!period.data.value" :rows="8" />
    <template v-else>
      <PeriodHeader
        :period="period.data.value"
        :summary="summary.data.value ?? null"
        :solver-enabled="solverEnabled"
        @show-errors="openViolations('ERROR')"
        @show-violations="openViolations(null)"
        @recheck="recheck"
      />
      <CollaboratorBanner :period-id="periodId" />
      <Message v-if="notEditable" severity="secondary" :closable="false">
        {{ t('rosterUi.archivedNote') }}
      </Message>

      <div class="toolbar">
        <SelectButton
          :model-value="view"
          :options="viewOptions"
          option-label="label"
          option-value="value"
          :allow-empty="false"
          :aria-label="t('rosterUi.view.label')"
          @update:model-value="setQuery({ view: $event === 'board' ? 'board' : undefined })"
        />
        <button type="button" class="link" @click="openViolations(null)">
          {{
            t('rosterUi.openViolations', {
              errors: violations.data.value?.errors ?? 0,
              warnings: violations.data.value?.warnings ?? 0,
            })
          }}
        </button>
        <RouterLink :to="{ name: 'period-violations', params: { periodId } }" class="link">
          {{ t('rosterUi.violationsPage') }}
        </RouterLink>
        <Button
          v-if="can('viewReports')"
          :label="t('rosterUi.downloadCsv')"
          icon="pi pi-download"
          severity="secondary"
          outlined
          size="small"
          :loading="downloadCsv.isPending.value"
          @click="downloadRosterCsv"
        />
        <Button
          v-if="canCreatePairing && view === 'list'"
          class="create-pairing"
          :label="t('rosterUi.builder.createButton')"
          icon="pi pi-plus"
          size="small"
          @click="builderOpen = true"
        />
      </div>
      <PairingBuilderDialog
        v-if="canCreatePairing"
        v-model:visible="builderOpen"
        :period-id="periodId"
        @saved="onPairingCreated"
      />

      <div class="workspace" :class="{ 'with-panel': selectedPairing }">
        <div class="main">
          <PairingList
            v-if="view === 'list'"
            v-model:unfilled-only="unfilledOnly"
            v-model:filter="listFilter"
            :rows="rows"
            :loading="pairings.isFetching.value"
            :error="pairings.error.value"
            :selected-id="selectedPairing"
            @select="selectPairing"
            @retry="pairings.refetch()"
          />
          <template v-else>
            <ErrorState
              v-if="crew.error.value || assignments.error.value"
              :error="crew.error.value ?? assignments.error.value"
              @retry="(crew.refetch(), assignments.refetch())"
            />
            <LoadingSkeleton v-else-if="!crew.data.value || !assignments.data.value" :rows="10" />
            <CrewBoard
              v-else
              :groups="boardGroups"
              :days="days"
              :highlighted-crew-id="highlightedCrew"
              :absences-loading="absences.isFetching.value"
              @select-pairing="selectPairing"
              @select-crew="selectCrew"
            />
          </template>
        </div>
        <PairingPanel
          v-if="selectedPairing && period.data.value.status"
          :key="selectedPairing"
          class="side"
          :pairing-id="selectedPairing"
          :period-status="period.data.value.status"
          :violations="allViolations"
          @close="closePanel"
          @select-violation="onViolationSelect"
        />
      </div>

      <Drawer
        v-model:visible="violationsOpen"
        position="right"
        :header="t('violations.title')"
        :aria-label="t('violations.title')"
        class="violations-drawer"
      >
        <p v-if="violationSeverity || highlightedCrew" class="muted">
          {{ t('rosterUi.violationsFiltered') }}
          <button type="button" class="link" @click="clearViolationFilter">
            {{ t('rosterUi.clearFilter') }}
          </button>
        </p>
        <ErrorState
          v-if="drawerViolations.error.value"
          :error="drawerViolations.error.value"
          @retry="drawerViolations.refetch()"
        />
        <LoadingSkeleton v-else-if="!drawerViolations.data.value" :rows="5" />
        <ViolationList
          v-else
          :violations="drawerViolations.data.value.violations ?? []"
          groupable
          interactive
          @select="onViolationSelect"
        />
      </Drawer>
    </template>
  </section>
</template>

<style scoped>
.create-pairing {
  margin-left: auto;
}

.page {
  display: grid;
  gap: var(--space-4);
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-4);
}

.link {
  padding: 0;
  border: 0;
  background: none;
  color: var(--c-primary);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.workspace {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
}

.workspace.with-panel {
  grid-template-columns: minmax(0, 1fr) minmax(24rem, 30rem);
}

.main {
  min-width: 0;
}

@media (width < 1280px) {
  .workspace.with-panel {
    grid-template-columns: minmax(0, 1fr);
  }

  .side {
    position: fixed;
    inset: var(--topbar-height) 0 0 auto;
    z-index: 20;
    width: min(30rem, 100vw);
    overflow: auto;
    box-shadow: var(--shadow-1);
  }
}

.muted {
  color: var(--c-text-muted);
}

:global(.violations-drawer) {
  width: min(36rem, 100vw);
}
</style>
