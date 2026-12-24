<script setup lang="ts">
import Button from 'primevue/button'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import TabPanel from 'primevue/tabpanel'
import TabPanels from 'primevue/tabpanels'
import Tabs from 'primevue/tabs'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ApiError } from '@/api/errors'
import type { AssignedCrew, DutyView, PeriodStatus, Position, Violation } from '@/api/types'
import ConfirmDialog from '@/shared/components/ConfirmDialog.vue'
import ErrorState from '@/shared/components/ErrorState.vue'
import LoadingSkeleton from '@/shared/components/LoadingSkeleton.vue'
import ReasonDialog from '@/shared/components/ReasonDialog.vue'
import SeverityBadge from '@/shared/components/SeverityBadge.vue'
import TimeText from '@/shared/components/TimeText.vue'
import VersionConflictDialog from '@/shared/components/VersionConflictDialog.vue'
import ViolationList from '@/shared/components/ViolationList.vue'
import { useNotify } from '@/shared/composables/useNotify'
import { usePermissions } from '@/shared/composables/usePermissions'
import { describeError } from '@/shared/util/describeError'
import { POSITION_LABEL_KEYS, positionRank } from '@/shared/util/domainLabels'
import { violationsForAssignment, worstSeverity } from '@/shared/util/violations'
import { usePairingDetail } from '../queries/useRosterQueries'
import { useAssignmentMutations, usePeriodReload } from '../queries/useRosterMutations'
import AssignDialog from './AssignDialog.vue'
import PairingBuilderDialog from './PairingBuilderDialog.vue'
import { canDeletePairing } from '../model/legBuilder'
import { usePairingMutations } from '../queries/usePairingMutations'

const props = defineProps<{
  pairingId: string
  periodStatus: PeriodStatus
  /** Pelanggaran periode; panel memilih yang menyangkut pairing ini. */
  violations: readonly Violation[]
}>()
const emit = defineEmits<{ close: []; selectViolation: [violation: Violation] }>()
const { t } = useI18n()
const { can } = usePermissions()
const notify = useNotify()
const reload = usePeriodReload()
const { remove } = useAssignmentMutations()

const detail = usePairingDetail(() => props.pairingId)
const pairingWrites = usePairingMutations()
/** Ubah leg dan hapus pairing: SCHEDULER dan ADMIN, hanya periode DRAFT (PRD frontend 13). */
const canEditLegs = computed(
  () => can('editPeriodFlightsPairings') && props.periodStatus === 'DRAFT',
)
const assignmentCount = computed(() => detail.data.value?.assignments?.length ?? 0)
const builderOpen = ref(false)
const deleteOpen = ref(false)

async function deletePairing(): Promise<void> {
  const data = detail.data.value
  if (!data?.id) return
  try {
    await pairingWrites.remove.mutateAsync({ id: data.id, version: data.version ?? 0 })
    notify.success(t('rosterUi.builder.deleted', { code: data.code ?? '' }))
    deleteOpen.value = false
    emit('close')
  } catch (error) {
    deleteOpen.value = false
    notify.error(error)
    void detail.refetch()
  }
}
const pairing = computed(() => detail.data.value)
const canWrite = computed(
  () =>
    can('editAssignments') &&
    (props.periodStatus === 'DRAFT' || props.periodStatus === 'PUBLISHED'),
)

interface SlotRow {
  key: string
  position: Position
  slotNo: number
  assignment: AssignedCrew | null
  violations: Violation[]
}

const slots = computed<SlotRow[]>(() => {
  const data = pairing.value
  if (!data) return []
  const rows: SlotRow[] = []
  const complement = [...(data.complement ?? [])].sort(
    (a, b) => positionRank(a.position) - positionRank(b.position),
  )
  for (const item of complement) {
    if (!item.position) continue
    for (let slotNo = 1; slotNo <= (item.requiredCount ?? 0); slotNo += 1) {
      const assignment =
        data.assignments?.find((a) => a.position === item.position && a.slotNo === slotNo) ?? null
      rows.push({
        key: `${item.position}-${slotNo}`,
        position: item.position,
        slotNo,
        assignment,
        violations: assignment?.id ? violationsForAssignment(props.violations, assignment.id) : [],
      })
    }
  }
  return rows
})

const pairingViolations = computed(() =>
  props.violations.filter((v) => (v.pairingIds ?? []).includes(props.pairingId)),
)

const dutyGroups = computed(() => {
  const duties = pairing.value?.duties
  return [
    { key: 'cockpit', labelKey: 'rosterUi.panel.cockpit', items: duties?.cockpit ?? [] },
    { key: 'cabin', labelKey: 'rosterUi.panel.cabin', items: duties?.cabin ?? [] },
  ].filter((g) => g.items.length > 0)
})

function legsOf(duty: DutyView) {
  return (pairing.value?.legs ?? [])
    .filter((leg) => leg.dutyNo === duty.dutyNo)
    .sort((a, b) => (a.legNo ?? 0) - (b.legNo ?? 0))
}

const firstDuty = computed(() => pairing.value?.duties?.cockpit?.[0])

// Dialog tugaskan dan ganti.
const dialogOpen = ref(false)
const dialogSlot = ref<SlotRow | null>(null)
function openAssign(slot: SlotRow): void {
  dialogSlot.value = slot
  dialogOpen.value = true
}
// Penugasan terbaru dari data yang sedang ditampilkan (versinya dipakai untuk If-Match).
const dialogAssignment = computed(() =>
  dialogSlot.value?.assignment
    ? (slots.value.find((s) => s.key === dialogSlot.value?.key)?.assignment ?? null)
    : null,
)
const crewInPairing = computed(() =>
  (pairing.value?.assignments ?? []).flatMap((a) => (a.crewMemberId ? [a.crewMemberId] : [])),
)

// Hapus penugasan.
const removing = ref<SlotRow | null>(null)
const confirmOpen = ref(false)
const reasonOpen = ref(false)
const conflictOpen = ref(false)
function askRemove(slot: SlotRow): void {
  removing.value = slot
  if (props.periodStatus === 'PUBLISHED') reasonOpen.value = true
  else confirmOpen.value = true
}
async function doRemove(changeReason?: string): Promise<void> {
  const assignment = removing.value?.assignment
  if (!assignment?.id) return
  try {
    await remove.mutateAsync({
      id: assignment.id,
      version: assignment.version ?? 0,
      changeReason,
    })
    notify.success(t('rosterUi.panel.removed'))
  } catch (error) {
    if (error instanceof ApiError && describeError(error).kind === 'version-conflict') {
      conflictOpen.value = true
    } else {
      notify.error(error)
      const presentation = error instanceof ApiError ? describeError(error) : null
      if (presentation?.kind === 'toast' && presentation.reload) await reload()
    }
  } finally {
    confirmOpen.value = false
    reasonOpen.value = false
  }
}
async function onConflictReload(): Promise<void> {
  conflictOpen.value = false
  await reload()
}
</script>

<template>
  <aside class="panel" :aria-label="t('rosterUi.panel.label')" data-testid="pairing-panel">
    <header class="head">
      <div>
        <h2 class="title">{{ pairing?.code ?? t('common.loading') }}</h2>
        <p v-if="pairing" class="meta">
          {{ pairing.aircraftTypeCode }} ·
          {{ t('rosterUi.panel.base', { base: pairing.baseAirport }) }}
          <template v-if="pairing.spanStart && pairing.spanEnd">
            · <TimeText :value="pairing.spanStart" mode="datetime" /> –
            <TimeText :value="pairing.spanEnd" mode="datetime" />
          </template>
        </p>
      </div>
      <Button
        icon="pi pi-times"
        text
        rounded
        severity="secondary"
        :aria-label="t('rosterUi.panel.close')"
        @click="emit('close')"
      />
    </header>

    <div v-if="pairing && canEditLegs" class="pairing-actions">
      <Button
        :label="t('rosterUi.builder.editLegs')"
        icon="pi pi-pencil"
        size="small"
        severity="secondary"
        outlined
        @click="builderOpen = true"
      />
      <Button
        :label="t('rosterUi.builder.delete')"
        icon="pi pi-trash"
        size="small"
        severity="danger"
        outlined
        :disabled="!canDeletePairing(assignmentCount)"
        :aria-describedby="canDeletePairing(assignmentCount) ? undefined : 'pairing-delete-note'"
        @click="deleteOpen = true"
      />
      <small v-if="!canDeletePairing(assignmentCount)" id="pairing-delete-note" class="muted">
        {{ t('rosterUi.builder.deleteBlocked', { n: assignmentCount }) }}
      </small>
    </div>

    <ErrorState v-if="detail.error.value" :error="detail.error.value" @retry="detail.refetch()" />
    <LoadingSkeleton v-else-if="!pairing" :rows="6" />
    <Tabs v-else value="pairing">
      <TabList>
        <Tab value="pairing">{{ t('rosterUi.panel.tabPairing') }}</Tab>
        <Tab value="violations">
          {{ t('rosterUi.panel.tabViolations', { n: pairingViolations.length }) }}
        </Tab>
      </TabList>
      <TabPanels>
        <TabPanel value="pairing">
          <section class="section">
            <h3>{{ t('rosterUi.panel.slots') }}</h3>
            <ul class="slots">
              <li v-for="slot in slots" :key="slot.key" class="slot" data-testid="slot-row">
                <span class="slot-pos">
                  {{ t(POSITION_LABEL_KEYS[slot.position]) }} {{ slot.slotNo }}
                </span>
                <span v-if="slot.assignment" class="slot-crew">
                  {{ slot.assignment.fullName }}
                  <span class="muted">({{ slot.assignment.employeeNo }})</span>
                  <SeverityBadge
                    v-if="slot.violations.length"
                    :severity="worstSeverity(slot.violations)"
                  />
                </span>
                <span v-else class="slot-empty">{{ t('rosterUi.panel.empty') }}</span>
                <span v-if="canWrite" class="slot-actions">
                  <template v-if="slot.assignment">
                    <Button
                      :label="t('rosterUi.panel.replace')"
                      size="small"
                      severity="secondary"
                      outlined
                      :aria-label="
                        t('rosterUi.panel.replaceAria', {
                          name: slot.assignment.fullName,
                          slot: `${t(POSITION_LABEL_KEYS[slot.position])} ${slot.slotNo}`,
                        })
                      "
                      @click="openAssign(slot)"
                    />
                    <Button
                      :label="t('rosterUi.panel.remove')"
                      size="small"
                      severity="danger"
                      text
                      :aria-label="
                        t('rosterUi.panel.removeAria', {
                          name: slot.assignment.fullName,
                          slot: `${t(POSITION_LABEL_KEYS[slot.position])} ${slot.slotNo}`,
                        })
                      "
                      @click="askRemove(slot)"
                    />
                  </template>
                  <Button
                    v-else
                    :label="t('rosterUi.panel.assign')"
                    size="small"
                    :aria-label="
                      t('rosterUi.panel.assignAria', {
                        slot: `${t(POSITION_LABEL_KEYS[slot.position])} ${slot.slotNo}`,
                      })
                    "
                    @click="openAssign(slot)"
                  />
                </span>
              </li>
            </ul>
          </section>

          <section v-for="group in dutyGroups" :key="group.key" class="section">
            <h3>{{ t(group.labelKey) }}</h3>
            <div v-for="duty in group.items" :key="duty.dutyNo" class="duty">
              <p class="duty-head">
                {{ t('rosterUi.panel.duty', { n: duty.dutyNo }) }} ·
                {{ t('rosterUi.panel.report') }}
                <TimeText v-if="duty.report" :value="duty.report" mode="datetime" />
                · {{ t('rosterUi.panel.release') }}
                <TimeText v-if="duty.release" :value="duty.release" :relative-to="duty.report" />
              </p>
              <ul v-if="group.key === 'cockpit'" class="legs">
                <li v-for="leg in legsOf(duty)" :key="leg.legNo">
                  <strong>{{ leg.flight?.flightNo }}</strong>
                  {{ leg.flight?.origin }}–{{ leg.flight?.destination }}
                  <TimeText v-if="leg.flight?.schedDeparture" :value="leg.flight.schedDeparture" />
                  –
                  <TimeText
                    v-if="leg.flight?.schedArrival"
                    :value="leg.flight.schedArrival"
                    :relative-to="leg.flight.schedDeparture ?? firstDuty?.report"
                  />
                </li>
              </ul>
            </div>
          </section>
        </TabPanel>
        <TabPanel value="violations">
          <ViolationList
            :violations="pairingViolations"
            groupable
            @select="emit('selectViolation', $event)"
          />
        </TabPanel>
      </TabPanels>
    </Tabs>

    <AssignDialog
      v-if="dialogSlot && pairing?.id"
      v-model:visible="dialogOpen"
      :pairing-id="pairing.id"
      :pairing-code="pairing.code ?? ''"
      :position="dialogSlot.position"
      :slot-no="dialogSlot.slotNo"
      :period-status="periodStatus"
      :assignment="dialogAssignment"
      :crew-in-pairing="crewInPairing"
    />
    <ConfirmDialog
      v-model:visible="confirmOpen"
      :title="t('rosterUi.panel.removeTitle')"
      :confirm-label="t('rosterUi.panel.remove')"
      danger
      :loading="remove.isPending.value"
      @confirm="doRemove()"
    >
      <p>
        {{
          t('rosterUi.panel.removeBody', {
            name: removing?.assignment?.fullName ?? '',
            code: pairing?.code ?? '',
          })
        }}
      </p>
    </ConfirmDialog>
    <ReasonDialog
      v-model:visible="reasonOpen"
      :title="t('rosterUi.panel.removeTitle')"
      :confirm-label="t('rosterUi.panel.remove')"
      danger
      :loading="remove.isPending.value"
      @confirm="doRemove($event)"
    >
      <p>
        {{
          t('rosterUi.panel.removeBody', {
            name: removing?.assignment?.fullName ?? '',
            code: pairing?.code ?? '',
          })
        }}
      </p>
    </ReasonDialog>
    <VersionConflictDialog
      v-model:visible="conflictOpen"
      :can-reapply="false"
      @reload="onConflictReload"
    />
    <PairingBuilderDialog
      v-if="pairing && canEditLegs"
      v-model:visible="builderOpen"
      :period-id="pairing.periodId ?? ''"
      :pairing="pairing"
      @reload="detail.refetch()"
    />
    <ConfirmDialog
      v-model:visible="deleteOpen"
      :title="t('rosterUi.builder.deleteTitle', { code: pairing?.code ?? '' })"
      :confirm-label="t('rosterUi.builder.delete')"
      danger
      :loading="pairingWrites.remove.isPending.value"
      @confirm="deletePairing"
    >
      {{ t('rosterUi.builder.deleteBody') }}
    </ConfirmDialog>
  </aside>
</template>

<style scoped>
.pairing-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-3);
}

.panel {
  display: grid;
  /* Kolom grid ikut menyempit; tanpa ini isi tab mendorong panel melewati tepi layar. */
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  align-content: start;
  gap: var(--space-3);
  padding: var(--space-4);
  border: 1px solid var(--c-border);
  border-radius: var(--radius);
  background: var(--c-surface);
}

.head {
  display: flex;
  justify-content: space-between;
  gap: var(--space-2);
}

.title {
  margin: 0;
  font-size: var(--text-lg);
}

.meta {
  margin: var(--space-1) 0 0;
  font-size: var(--text-sm);
  color: var(--c-text-muted);
}

.section h3 {
  margin: var(--space-3) 0 var(--space-2);
  font-size: var(--text-sm);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--c-text-muted);
}

.slots,
.legs {
  display: grid;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}

.slot {
  display: grid;
  grid-template-columns: 7rem minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-1) 0;
  border-bottom: 1px solid var(--c-border);
}

.slot-pos {
  font-size: var(--text-sm);
  color: var(--c-text-muted);
}

.slot-crew {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1) var(--space-2);
  align-items: center;
  min-width: 0;
}

.slot-empty {
  color: var(--c-warning-text);
  font-style: italic;
}

.slot-actions {
  display: inline-flex;
  gap: var(--space-1);
}

.muted {
  color: var(--c-text-muted);
}

.duty {
  margin-bottom: var(--space-2);
}

.duty-head {
  margin: 0 0 var(--space-1);
  font-size: var(--text-sm);
}

.legs li {
  font-size: var(--text-sm);
}
</style>
