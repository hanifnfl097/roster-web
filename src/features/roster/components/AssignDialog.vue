<script setup lang="ts">
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Tag from 'primevue/tag'
import Textarea from 'primevue/textarea'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { z } from 'zod'
import { ApiError } from '@/api/errors'
import type {
  AssignedCrew,
  AssignmentRequest,
  Candidate,
  PeriodStatus,
  Position,
  ValidationResult,
  Violation,
} from '@/api/types'
import FormField from '@/shared/components/FormField.vue'
import VersionConflictDialog from '@/shared/components/VersionConflictDialog.vue'
import ViolationList from '@/shared/components/ViolationList.vue'
import { useNotify } from '@/shared/composables/useNotify'
import { useIdempotencyKey } from '@/shared/query'
import { describeError } from '@/shared/util/describeError'
import { POSITION_LABEL_KEYS } from '@/shared/util/domainLabels'
import { useCandidates, useCrewByPosition } from '../queries/useRosterQueries'
import { useAssignmentMutations, usePeriodReload } from '../queries/useRosterMutations'

/** Panjang changeReason dari kontrak (AssignmentUpdateRequest: 5 sampai 200). */
const REASON_MIN = 5
const REASON_MAX = 200

const props = defineProps<{
  pairingId: string
  pairingCode: string
  position: Position
  slotNo: number
  periodStatus: PeriodStatus
  /** Diisi pada mode ganti: penugasan yang sedang ditampilkan (versinya dipakai untuk If-Match). */
  assignment?: AssignedCrew | null
  /** Kru yang sudah ada di pairing; disaring dari daftar cadangan mode ganti. */
  crewInPairing?: readonly string[]
}>()
const visible = defineModel<boolean>('visible', { required: true })
const { t } = useI18n()
const notify = useNotify()
const reload = usePeriodReload()
const { validate, create, replace } = useAssignmentMutations()
const idempotency = useIdempotencyKey()

const isReplace = computed(() => props.assignment != null)
const needsReason = computed(() => props.periodStatus === 'PUBLISHED')
const candidates = useCandidates(
  () => props.pairingId,
  () => props.position,
  () => visible.value,
)

/**
 * Kontrak candidates mengembalikan daftar kosong bila posisi sudah penuh, yang selalu terjadi saat
 * mengganti kru di posisi penuh. Dialog Ganti lalu memakai daftar kru aktif berposisi sama, tanpa
 * petunjuk kelayakan; keputusan tetap dari respons PUT (ADR 0002 butir 21).
 */
const usesCrewFallback = computed(
  () => isReplace.value && candidates.isSuccess.value && (candidates.data.value?.length ?? 0) === 0,
)
const crewFallback = useCrewByPosition(
  () => props.position,
  () => visible.value && usesCrewFallback.value,
)
const rows = computed<Candidate[]>(() => {
  if (!usesCrewFallback.value) return candidates.data.value ?? []
  const taken = new Set(props.crewInPairing ?? [])
  return (crewFallback.data.value ?? []).flatMap((crew) =>
    crew.id && !taken.has(crew.id)
      ? [{ crewMemberId: crew.id, fullName: crew.fullName, employeeNo: crew.employeeNo }]
      : [],
  )
})
const tableLoading = computed(
  () => candidates.isFetching.value || (usesCrewFallback.value && crewFallback.isFetching.value),
)

const search = ref('')
const selected = ref<Candidate | null>(null)
const reason = ref('')
const reasonTouched = ref(false)
const dryRun = ref<ValidationResult | null>(null)
const rejected = ref<Violation[] | null>(null)
const reasonServerError = ref<string | null>(null)
const conflictOpen = ref(false)

watch(visible, (open) => {
  if (!open) return
  idempotency.reset()
  search.value = ''
  selected.value = null
  reason.value = ''
  reasonTouched.value = false
  dryRun.value = null
  rejected.value = null
  reasonServerError.value = null
})

const reasonSchema = z.string().trim().min(REASON_MIN).max(REASON_MAX)
const reasonValid = computed(
  () => !needsReason.value || reasonSchema.safeParse(reason.value).success,
)
const reasonError = computed(() => {
  if (reasonServerError.value) return reasonServerError.value
  if (!needsReason.value || !reasonTouched.value || reasonValid.value) return null
  return reason.value.trim().length < REASON_MIN
    ? t('dialogs.reasonTooShort', { min: REASON_MIN })
    : t('dialogs.reasonTooLong', { max: REASON_MAX })
})

const filtered = computed(() => {
  const needle = search.value.trim().toLowerCase()
  const list = rows.value
  if (!needle) return list
  return list.filter(
    (c) =>
      (c.fullName ?? '').toLowerCase().includes(needle) ||
      (c.employeeNo ?? '').toLowerCase().includes(needle),
  )
})

function requestBody(crewMemberId: string): AssignmentRequest {
  return {
    pairingId: props.pairingId,
    crewMemberId,
    position: props.position,
    slotNo: props.slotNo,
    changeReason: needsReason.value && reasonValid.value ? reason.value.trim() : undefined,
  }
}

async function runDryRun(): Promise<void> {
  const crewId = selected.value?.crewMemberId
  if (!crewId || isReplace.value) return
  dryRun.value = null
  try {
    dryRun.value = await validate.mutateAsync(requestBody(crewId))
  } catch (error) {
    notify.error(error)
  }
}

watch(selected, () => {
  rejected.value = null
  void runDryRun()
})

const shownViolations = computed<Violation[]>(
  () => rejected.value ?? dryRun.value?.violations ?? [],
)
const hasWarnings = computed(() => shownViolations.value.some((v) => v.severity === 'WARNING'))
const busy = computed(() => create.isPending.value || replace.isPending.value)
const canSubmit = computed(() => {
  if (!selected.value?.crewMemberId || busy.value || rejected.value) return false
  if (!reasonValid.value) return false
  if (isReplace.value) return selected.value.crewMemberId !== props.assignment?.crewMemberId
  return dryRun.value?.allowed === true && !validate.isPending.value
})

async function handleFailure(error: unknown): Promise<void> {
  if (!(error instanceof ApiError)) {
    notify.error(error)
    return
  }
  const presentation = describeError(error)
  switch (presentation.kind) {
    case 'violations':
      // Data berubah sesudah dry-run: tampilkan alasan penolakan, dialog tetap terbuka (PRD 12).
      rejected.value = presentation.violations
      return
    case 'version-conflict':
      conflictOpen.value = true
      return
    case 'fields':
      if (error.code === 'DUPLICATE_RESOURCE') {
        // Slot sudah diisi orang lain.
        notify.error(error)
        visible.value = false
        await reload()
        return
      }
      reasonServerError.value = presentation.fields.changeReason ?? null
      if (!reasonServerError.value) notify.error(error)
      return
    case 'toast':
      notify.error(error)
      if (presentation.reload) {
        visible.value = false
        await reload()
      }
      return
    default:
      notify.error(error)
  }
}

async function submit(): Promise<void> {
  reasonTouched.value = true
  const crewId = selected.value?.crewMemberId
  if (!crewId || !canSubmit.value) return
  try {
    if (isReplace.value && props.assignment?.id) {
      await replace.mutateAsync({
        id: props.assignment.id,
        version: props.assignment.version ?? 0,
        crewMemberId: crewId,
        changeReason: needsReason.value ? reason.value.trim() : undefined,
      })
      notify.success(t('rosterUi.assign.replaced'))
    } else {
      const body = requestBody(crewId)
      const created = await create.mutateAsync({
        body,
        idempotencyKey: idempotency.keyFor(body),
      })
      const warnings = created.warnings?.length ?? 0
      notify.success(
        t('rosterUi.assign.saved'),
        warnings > 0 ? t('rosterUi.assign.savedWarnings', { n: warnings }) : undefined,
      )
    }
    idempotency.settle()
    visible.value = false
  } catch (error) {
    idempotency.settle(error)
    await handleFailure(error)
  }
}

async function onConflictReload(): Promise<void> {
  conflictOpen.value = false
  visible.value = false
  await reload()
}

async function onConflictReapply(): Promise<void> {
  // Ambil data terbaru (versi baru masuk lewat prop assignment), pilihan pengguna tetap.
  // Tidak menyimpan otomatis: pengguna menekan Ganti lagi (PRD 17).
  await reload()
  conflictOpen.value = false
}

function onReasonInput(): void {
  reasonServerError.value = null
  if (!isReplace.value && selected.value) void runDryRun()
}
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :header="
      t(isReplace ? 'rosterUi.assign.replaceTitle' : 'rosterUi.assign.title', { code: pairingCode })
    "
    :closable="!busy"
    :style="{ width: '52rem', maxWidth: '96vw' }"
  >
    <div class="body">
      <p class="slot">
        {{
          t('rosterUi.assign.slot', { position: t(POSITION_LABEL_KEYS[position]), slot: slotNo })
        }}
        <span v-if="assignment" class="muted">
          · {{ t('rosterUi.assign.current', { name: assignment.fullName }) }}
        </span>
      </p>
      <InputText
        v-model="search"
        :placeholder="t('rosterUi.assign.search')"
        :aria-label="t('rosterUi.assign.search')"
        class="search"
      />
      <Message v-if="usesCrewFallback" severity="info" size="small" :closable="false">
        {{ t('rosterUi.assign.fallbackHint') }}
      </Message>
      <DataTable
        v-model:selection="selected"
        :value="filtered"
        data-key="crewMemberId"
        selection-mode="single"
        :meta-key-selection="false"
        :loading="tableLoading"
        scrollable
        scroll-height="18rem"
        size="small"
        :table-props="{ 'aria-label': t('rosterUi.assign.candidates') }"
        data-testid="candidate-table"
      >
        <Column :header="t('rosterUi.assign.crew')">
          <template #body="{ data }">
            <span class="crew">
              {{ data.fullName }} <span class="muted">({{ data.employeeNo }})</span>
              <Tag
                v-if="assignment && data.crewMemberId === assignment.crewMemberId"
                :value="t('rosterUi.assign.onDuty')"
                severity="info"
              />
            </span>
          </template>
        </Column>
        <Column :header="t('rosterUi.assign.eligibility')">
          <template #body="{ data }">
            <Tag
              v-if="data.eligible != null"
              :value="t(data.eligible ? 'rosterUi.assign.eligible' : 'rosterUi.assign.ineligible')"
              :severity="data.eligible ? 'success' : 'danger'"
            />
            <span v-else class="muted">{{ t('rosterUi.assign.unknown') }}</span>
          </template>
        </Column>
        <Column :header="t('rosterUi.assign.counts')">
          <template #body="{ data }">
            <span v-if="data.eligible == null" class="muted">{{
              t('rosterUi.assign.unknown')
            }}</span>
            <span v-else class="tabular">{{
              t('violations.counts', {
                errors: data.errorCount ?? 0,
                warnings: data.warningCount ?? 0,
              })
            }}</span>
          </template>
        </Column>
        <Column :header="t('rosterUi.assign.reason')">
          <template #body="{ data }">
            <!-- Penjelasan satu baris dari backend (topViolation.message), tidak diubah. -->
            <span class="reason">{{ data.topViolation?.message ?? '' }}</span>
          </template>
        </Column>
        <template #empty>
          <span class="muted">{{ t('rosterUi.assign.noCandidates') }}</span>
        </template>
      </DataTable>

      <FormField
        v-if="needsReason"
        :label="t('rosterUi.assign.changeReason')"
        input-id="change-reason"
        :error="reasonError"
        :help="t('rosterUi.assign.notifyNote')"
        required
      >
        <template #default="{ attrs, invalid }">
          <Textarea
            v-bind="attrs"
            v-model="reason"
            :aria-label="t('rosterUi.assign.changeReason')"
            rows="2"
            :maxlength="REASON_MAX"
            :invalid="invalid"
            @blur="reasonTouched = true"
            @change="onReasonInput"
          />
        </template>
      </FormField>

      <section v-if="selected" class="result" aria-live="polite" data-testid="dry-run-result">
        <p v-if="validate.isPending.value" class="muted">{{ t('rosterUi.assign.checking') }}</p>
        <template v-else>
          <Message v-if="rejected" severity="error" :closable="false">
            {{ t('rosterUi.assign.rejected') }}
          </Message>
          <Message v-else-if="dryRun && !dryRun.allowed" severity="error" :closable="false">
            {{ t('rosterUi.assign.notAllowed') }}
          </Message>
          <Message v-else-if="dryRun && hasWarnings" severity="warn" :closable="false">
            {{ t('rosterUi.assign.allowedWithWarnings') }}
          </Message>
          <Message v-else-if="dryRun" severity="success" :closable="false">
            {{ t('rosterUi.assign.allowed') }}
          </Message>
          <Message v-else-if="isReplace" severity="info" :closable="false">
            {{ t('rosterUi.assign.replaceHint') }}
          </Message>
          <ViolationList :violations="shownViolations" />
        </template>
      </section>
    </div>
    <template #footer>
      <Button
        :label="t('common.cancel')"
        severity="secondary"
        text
        :disabled="busy"
        @click="visible = false"
      />
      <Button
        :label="t(isReplace ? 'rosterUi.assign.replaceSubmit' : 'rosterUi.assign.submit')"
        :disabled="!canSubmit"
        :loading="busy"
        @click="submit"
      />
    </template>
  </Dialog>
  <VersionConflictDialog
    v-model:visible="conflictOpen"
    @reload="onConflictReload"
    @reapply="onConflictReapply"
  />
</template>

<style scoped>
.body {
  display: grid;
  gap: var(--space-3);
}

.slot {
  margin: 0;
  font-weight: 600;
}

.search {
  max-width: 20rem;
}

.crew {
  display: inline-flex;
  gap: var(--space-2);
  align-items: center;
}

.muted {
  color: var(--c-text-muted);
  font-weight: 400;
}

.reason {
  font-size: var(--text-sm);
}

.result {
  display: grid;
  gap: var(--space-2);
}
</style>
