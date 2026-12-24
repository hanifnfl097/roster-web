<script setup lang="ts">
import Button from 'primevue/button'
import Message from 'primevue/message'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ApiError, type ApiViolation } from '@/api/errors'
import ConfirmDialog from '@/shared/components/ConfirmDialog.vue'
import ErrorState from '@/shared/components/ErrorState.vue'
import LoadingSkeleton from '@/shared/components/LoadingSkeleton.vue'
import ReasonDialog from '@/shared/components/ReasonDialog.vue'
import StatusBadge from '@/shared/components/StatusBadge.vue'
import TimeText from '@/shared/components/TimeText.vue'
import ViolationList from '@/shared/components/ViolationList.vue'
import { useNotify } from '@/shared/composables/useNotify'
import { usePermissions } from '@/shared/composables/usePermissions'
import { describeError } from '@/shared/util/describeError'
import { canApproveSwap, snapshotViolations, SWAP_NOTE_MAX } from '../model/swapRules'
import { useSwapDetail, useSwapMutations } from '../queries/useSwaps'
import SwapAssignmentText from './SwapAssignmentText.vue'
import SwapSteps from './SwapSteps.vue'

/**
 * Rincian tukar untuk scheduler (PRD frontend 15): dua penugasan berdampingan, pelanggaran
 * hasil validasi saat diajukan (validationSnapshot.atRequest), setujui atau tolak.
 */
const props = defineProps<{ swapId: string }>()
const { t } = useI18n()
const notify = useNotify()
const { actor } = usePermissions()
const detail = useSwapDetail(() => props.swapId)
const { approve, reject } = useSwapMutations()

const swap = computed(() => detail.data.value ?? null)
const violations = computed(() => snapshotViolations(swap.value?.validationSnapshot))
const canDecide = computed(() => (swap.value ? canApproveSwap(swap.value, actor.value) : false))
const party = (p: { employeeNo?: string; fullName?: string } | undefined) =>
  p ? `${p.employeeNo ?? ''} ${p.fullName ?? ''}`.trim() : t('swaps.unknownCrew')

const confirmingApprove = ref(false)
const rejecting = ref(false)
const illegal = ref<{ message: string; violations: ApiViolation[] } | null>(null)

async function handleError(error: unknown): Promise<void> {
  if (!(error instanceof ApiError)) throw error
  const presentation = describeError(error)
  if (presentation.kind === 'violations') {
    illegal.value = { message: presentation.message, violations: presentation.violations }
  } else {
    notify.error(error)
  }
  await detail.refetch()
}

async function doApprove(): Promise<void> {
  const current = swap.value
  if (!current?.id || current.version == null) return
  illegal.value = null
  try {
    await approve.mutateAsync({ id: current.id, version: current.version })
    notify.success(t('swaps.approved'))
  } catch (error) {
    await handleError(error)
  } finally {
    confirmingApprove.value = false
  }
}

async function doReject(note: string): Promise<void> {
  const current = swap.value
  if (!current?.id || current.version == null) return
  try {
    await reject.mutateAsync({ id: current.id, version: current.version, note })
    notify.success(t('swaps.rejected'))
  } catch (error) {
    await handleError(error)
  } finally {
    rejecting.value = false
  }
}
</script>

<template>
  <ErrorState v-if="detail.error.value" :error="detail.error.value" @retry="detail.refetch()" />
  <LoadingSkeleton v-else-if="!swap" :rows="4" />
  <section v-else class="detail" data-testid="swap-detail">
    <div class="status">
      <StatusBadge kind="swap" :value="swap.status" />
      <SwapSteps :status="swap.status" />
    </div>
    <div class="sides">
      <section class="side">
        <h3>{{ t('swaps.requester') }}</h3>
        <p>{{ party(swap.requester) }}</p>
        <p class="label">{{ t('swaps.gives') }}</p>
        <SwapAssignmentText
          :assignment="swap.requesterAssignment"
          :empty-text="t('swaps.nothing')"
        />
      </section>
      <section class="side">
        <h3>{{ t('swaps.target') }}</h3>
        <p>{{ party(swap.target) }}</p>
        <p class="label">{{ t('swaps.gives') }}</p>
        <SwapAssignmentText :assignment="swap.counterAssignment" :empty-text="t('swaps.nothing')" />
      </section>
    </div>
    <dl class="facts">
      <template v-if="swap.reason">
        <dt>{{ t('swaps.reason') }}</dt>
        <dd>{{ swap.reason }}</dd>
      </template>
      <dt>{{ t('swaps.createdAt') }}</dt>
      <dd><TimeText v-if="swap.createdAt" :value="swap.createdAt" mode="datetime" /></dd>
      <dt>{{ t('swaps.expiresAt') }}</dt>
      <dd><TimeText v-if="swap.expiresAt" :value="swap.expiresAt" mode="datetime" /></dd>
      <template v-if="swap.decisionNote">
        <dt>{{ t('swaps.decisionNote') }}</dt>
        <dd>{{ swap.decisionNote }}</dd>
      </template>
    </dl>
    <section class="checks">
      <h3>{{ t('swaps.checkHeading') }}</h3>
      <ViolationList :violations="violations" />
    </section>
    <div v-if="illegal" class="illegal" data-testid="swap-illegal">
      <Message severity="error" :closable="false">{{ illegal.message }}</Message>
      <ViolationList :violations="illegal.violations" />
    </div>
    <div v-if="canDecide" class="actions">
      <Button
        :label="t('swaps.approve')"
        icon="pi pi-check"
        :loading="approve.isPending.value"
        @click="confirmingApprove = true"
      />
      <Button
        :label="t('swaps.reject')"
        icon="pi pi-times"
        severity="danger"
        outlined
        @click="rejecting = true"
      />
    </div>
    <ConfirmDialog
      v-model:visible="confirmingApprove"
      :title="t('swaps.approveTitle')"
      :confirm-label="t('swaps.approve')"
      :loading="approve.isPending.value"
      @confirm="doApprove"
    >
      <p>{{ t('swaps.approveBody') }}</p>
    </ConfirmDialog>
    <ReasonDialog
      v-model:visible="rejecting"
      :title="t('swaps.rejectTitle')"
      :confirm-label="t('swaps.reject')"
      :label="t('swaps.rejectReason')"
      :min="1"
      :max="SWAP_NOTE_MAX"
      :loading="reject.isPending.value"
      danger
      @confirm="doReject"
    />
  </section>
</template>

<style scoped>
.detail {
  display: grid;
  gap: var(--space-4);
}

.status {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

.sides {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: var(--space-3);
}

.side {
  display: grid;
  gap: var(--space-1);
  align-content: start;
  padding: var(--space-3);
  border: 1px solid var(--c-border);
  border-radius: var(--radius);
}

.side h3,
.checks h3 {
  margin: 0;
  font-size: var(--text-sm);
}

.side p {
  margin: 0;
}

.label {
  color: var(--c-text-muted);
  font-size: var(--text-sm);
}

.facts {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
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

.checks,
.illegal {
  display: grid;
  gap: var(--space-2);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
</style>
