<script setup lang="ts">
import Button from 'primevue/button'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { SwapRequestResponse } from '@/api/types'
import StatusBadge from '@/shared/components/StatusBadge.vue'
import TimeText from '@/shared/components/TimeText.vue'
import type { Actor } from '@/shared/util/permissions'
import {
  canAcceptSwap,
  canCancelSwap,
  canDeclineSwap,
  expiryCountdown,
  isOpenSwap,
  swapDirection,
} from '../model/swapRules'
import SwapAssignmentText from './SwapAssignmentText.vue'
import SwapSteps from './SwapSteps.vue'

/** Kartu permintaan tukar untuk kru: apa yang diberikan dan diterima, jalur status, aksi. */
const props = defineProps<{ swap: SwapRequestResponse; actor: Actor; busy?: boolean }>()
const emit = defineEmits<{ accept: []; decline: []; cancel: [] }>()
const { t } = useI18n()

const incoming = computed(() => swapDirection(props.swap, props.actor) === 'incoming')
const other = computed(() => {
  const party = incoming.value ? props.swap.requester : props.swap.target
  return party ? `${party.employeeNo ?? ''} ${party.fullName ?? ''}`.trim() : t('swaps.unknownCrew')
})
/** Dari sudut pandang saya: penugasan yang saya lepas dan yang saya terima. */
const give = computed(() =>
  incoming.value ? props.swap.counterAssignment : props.swap.requesterAssignment,
)
const take = computed(() =>
  incoming.value ? props.swap.requesterAssignment : props.swap.counterAssignment,
)
const countdown = computed(() =>
  isOpenSwap(props.swap.status) ? expiryCountdown(props.swap.expiresAt) : null,
)
const finalNote = computed(() =>
  props.swap.status && props.swap.status !== 'APPROVED' && !isOpenSwap(props.swap.status)
    ? props.swap.decisionNote
    : null,
)
</script>

<template>
  <article class="card" data-testid="swap-card" :data-status="swap.status">
    <header class="head">
      <strong>{{
        incoming ? t('swaps.fromPeer', { name: other }) : t('swaps.toPeer', { name: other })
      }}</strong>
      <StatusBadge kind="swap" :value="swap.status" />
    </header>
    <dl class="exchange">
      <dt>{{ t('swaps.youGive') }}</dt>
      <dd><SwapAssignmentText :assignment="give" :empty-text="t('swaps.nothing')" /></dd>
      <dt>{{ t('swaps.youTake') }}</dt>
      <dd><SwapAssignmentText :assignment="take" :empty-text="t('swaps.nothing')" /></dd>
    </dl>
    <SwapSteps :status="swap.status" />
    <p v-if="swap.reason" class="muted">{{ t('swaps.reasonLine', { reason: swap.reason }) }}</p>
    <p v-if="finalNote" class="note">{{ t('swaps.decisionLine', { note: finalNote }) }}</p>
    <p class="meta">
      <span v-if="swap.createdAt">
        {{ t('swaps.createdAt') }} <TimeText :value="swap.createdAt" mode="datetime" />
      </span>
      <span v-if="countdown" class="countdown">{{ t(countdown.key, { n: countdown.n }) }}</span>
    </p>
    <div class="actions">
      <Button
        v-if="canAcceptSwap(swap, actor)"
        :label="t('swaps.accept')"
        icon="pi pi-check"
        size="small"
        :disabled="busy"
        @click="emit('accept')"
      />
      <Button
        v-if="canDeclineSwap(swap, actor)"
        :label="t('swaps.decline')"
        severity="danger"
        size="small"
        outlined
        :disabled="busy"
        @click="emit('decline')"
      />
      <Button
        v-if="canCancelSwap(swap, actor)"
        :label="t('swaps.cancel')"
        severity="secondary"
        size="small"
        outlined
        :disabled="busy"
        @click="emit('cancel')"
      />
    </div>
  </article>
</template>

<style scoped>
.card {
  display: grid;
  gap: var(--space-2);
  min-width: 0;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--c-border);
  border-radius: var(--radius);
  background: var(--c-surface);
}

.head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--space-2);
}

.exchange {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  gap: var(--space-1) var(--space-3);
  margin: 0;
}

.exchange dt {
  color: var(--c-text-muted);
}

.exchange dd {
  margin: 0;
}

.card p {
  margin: 0;
  overflow-wrap: anywhere;
}

.meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  font-size: var(--text-sm);
  color: var(--c-text-muted);
}

.countdown {
  color: var(--c-warning-text);
}

.note {
  font-size: var(--text-sm);
}

.muted {
  color: var(--c-text-muted);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.actions:empty {
  display: none;
}
</style>
