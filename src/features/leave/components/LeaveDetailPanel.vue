<script setup lang="ts">
import Button from 'primevue/button'
import Message from 'primevue/message'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ApiError, type ApiViolation } from '@/api/errors'
import ConfirmDialog from '@/shared/components/ConfirmDialog.vue'
import DateText from '@/shared/components/DateText.vue'
import ErrorState from '@/shared/components/ErrorState.vue'
import LoadingSkeleton from '@/shared/components/LoadingSkeleton.vue'
import ReasonDialog from '@/shared/components/ReasonDialog.vue'
import StatusBadge from '@/shared/components/StatusBadge.vue'
import TimeText from '@/shared/components/TimeText.vue'
import ViolationList from '@/shared/components/ViolationList.vue'
import { useNotify } from '@/shared/composables/useNotify'
import { usePermissions } from '@/shared/composables/usePermissions'
import { describeError } from '@/shared/util/describeError'
import { absenceLabelKey } from '@/shared/util/domainLabels'
import { canDecideLeave, LEAVE_NOTE_MAX } from '../model/leaveRules'
import { useLeaveDetail, useLeaveMutations } from '../queries/useLeave'
import LeaveConflictList from './LeaveConflictList.vue'

/** Rincian satu pengajuan untuk scheduler: data, bentrok terkini, setujui atau tolak (PRD 15). */
const props = defineProps<{ leaveId: string; crewLabel: string }>()
const { t } = useI18n()
const notify = useNotify()
const { actor } = usePermissions()
const detail = useLeaveDetail(() => props.leaveId)
const { approve, reject } = useLeaveMutations()

const leave = computed(() => detail.data.value ?? null)
const conflicts = computed(() => leave.value?.conflicts ?? [])
const typeKey = computed(() => absenceLabelKey(leave.value?.type))
const canDecide = computed(() => (leave.value ? canDecideLeave(leave.value, actor.value) : false))

const confirmingApprove = ref(false)
const rejecting = ref(false)
const blocked = ref<{ message: string; violations: ApiViolation[] } | null>(null)
const blockedOpen = computed({
  get: () => blocked.value !== null,
  set: (open) => {
    if (!open) blocked.value = null
  },
})

/** Galat keputusan: daftar pelanggaran apa adanya, selain itu toast; rincian dimuat ulang. */
async function handleError(error: unknown): Promise<void> {
  if (!(error instanceof ApiError)) throw error
  const presentation = describeError(error)
  if (presentation.kind === 'violations') {
    blocked.value = { message: presentation.message, violations: presentation.violations }
  } else {
    notify.error(error)
  }
  await detail.refetch()
}

function startApprove(): void {
  if (conflicts.value.length > 0) confirmingApprove.value = true
  else void doApprove()
}

async function doApprove(): Promise<void> {
  const current = leave.value
  if (!current?.id || current.version == null) return
  try {
    await approve.mutateAsync({ id: current.id, version: current.version })
    notify.success(t('leave.approved'))
  } catch (error) {
    await handleError(error)
  } finally {
    confirmingApprove.value = false
  }
}

async function doReject(note: string): Promise<void> {
  const current = leave.value
  if (!current?.id || current.version == null) return
  try {
    await reject.mutateAsync({ id: current.id, version: current.version, note })
    notify.success(t('leave.rejected'))
    rejecting.value = false
  } catch (error) {
    rejecting.value = false
    await handleError(error)
  }
}
</script>

<template>
  <ErrorState v-if="detail.error.value" :error="detail.error.value" @retry="detail.refetch()" />
  <LoadingSkeleton v-else-if="!leave" :rows="4" />
  <section v-else class="detail" data-testid="leave-detail">
    <dl class="facts">
      <dt>{{ t('leave.crew') }}</dt>
      <dd>{{ crewLabel }}</dd>
      <dt>{{ t('leave.type') }}</dt>
      <dd>{{ typeKey ? t(typeKey) : '' }}</dd>
      <dt>{{ t('leave.range') }}</dt>
      <dd>
        <DateText v-if="leave.startDate" :value="leave.startDate" /> –
        <DateText v-if="leave.endDate" :value="leave.endDate" />
      </dd>
      <dt>{{ t('leave.status') }}</dt>
      <dd><StatusBadge kind="leave" :value="leave.status" /></dd>
      <dt>{{ t('leave.createdAt') }}</dt>
      <dd><TimeText v-if="leave.createdAt" :value="leave.createdAt" mode="datetime" /></dd>
      <template v-if="leave.reason">
        <dt>{{ t('leave.reason') }}</dt>
        <dd>{{ leave.reason }}</dd>
      </template>
      <template v-if="leave.decisionNote">
        <dt>{{ t('leave.decisionNote') }}</dt>
        <dd>{{ leave.decisionNote }}</dd>
      </template>
    </dl>

    <section v-if="conflicts.length > 0" class="conflicts">
      <h3>{{ t('leave.conflictsHeading', { n: conflicts.length }) }}</h3>
      <LeaveConflictList :conflicts="conflicts" link-to-roster />
    </section>
    <p v-else-if="leave.status === 'PENDING'" class="muted">{{ t('leave.noConflicts') }}</p>

    <div v-if="canDecide" class="actions">
      <Button
        :label="t('leave.approve')"
        icon="pi pi-check"
        :loading="approve.isPending.value"
        @click="startApprove"
      />
      <Button
        :label="t('leave.reject')"
        icon="pi pi-times"
        severity="danger"
        outlined
        @click="rejecting = true"
      />
    </div>

    <ConfirmDialog
      v-model:visible="confirmingApprove"
      :title="t('leave.approveTitle')"
      :confirm-label="t('leave.approve')"
      :loading="approve.isPending.value"
      @confirm="doApprove"
    >
      <p>{{ t('leave.approveWithConflicts', { n: conflicts.length }) }}</p>
    </ConfirmDialog>
    <ReasonDialog
      v-model:visible="rejecting"
      :title="t('leave.rejectTitle')"
      :confirm-label="t('leave.reject')"
      :label="t('leave.rejectReason')"
      :min="1"
      :max="LEAVE_NOTE_MAX"
      :loading="reject.isPending.value"
      danger
      @confirm="doReject"
    />
    <ConfirmDialog
      v-model:visible="blockedOpen"
      :title="t('leave.blockedTitle')"
      :confirm-label="t('leave.close')"
      @confirm="blocked = null"
    >
      <Message severity="error" :closable="false">{{ blocked?.message }}</Message>
      <ViolationList :violations="blocked?.violations ?? []" />
      <p>{{ t('leave.blockedHint') }}</p>
    </ConfirmDialog>
  </section>
</template>

<style scoped>
.detail {
  display: grid;
  gap: var(--space-4);
}

.facts {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: var(--space-1) var(--space-3);
  margin: 0;
}

.facts dt {
  color: var(--c-text-muted);
}

.facts dd {
  margin: 0;
  overflow-wrap: anywhere;
}

.conflicts {
  display: grid;
  gap: var(--space-2);
}

.conflicts h3 {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--c-warning-text);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.muted {
  margin: 0;
  color: var(--c-text-muted);
}
</style>
