<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { SwapStatus } from '@/api/types'
import { swapSteps } from '../model/swapRules'

/** Jalur Rekan, Scheduler, Selesai; langkah aktif disorot dan diberi aria-current (PRD 15). */
const props = defineProps<{ status: SwapStatus | undefined }>()
const { t } = useI18n()
const steps = computed(() => swapSteps(props.status))
const LABELS = {
  peer: 'swaps.stepPeer',
  scheduler: 'swaps.stepScheduler',
  done: 'swaps.stepDone',
} as const
const STATE_LABELS = {
  done: 'swaps.stepStateDone',
  active: 'swaps.stepStateActive',
  todo: 'swaps.stepStateTodo',
  failed: 'swaps.stepStateFailed',
} as const
</script>

<template>
  <ol class="steps" :aria-label="t('swaps.stepsLabel')" data-testid="swap-steps">
    <li
      v-for="step in steps"
      :key="step.key"
      :class="`state-${step.state}`"
      :data-state="step.state"
      :aria-current="step.state === 'active' ? 'step' : undefined"
    >
      <span class="dot" aria-hidden="true" />
      <span>{{ t(LABELS[step.key]) }}</span>
      <span class="sr-only">{{ t(STATE_LABELS[step.state]) }}</span>
    </li>
  </ol>
</template>

<style scoped>
.steps {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  font-size: var(--text-sm);
  list-style: none;
}

.steps li {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  color: var(--c-text-muted);
}

.dot {
  width: 0.625rem;
  height: 0.625rem;
  border: 2px solid currentColor;
  border-radius: 50%;
}

.state-done {
  color: var(--c-success-text);
}

.state-done .dot {
  background: currentColor;
}

.state-active {
  color: var(--c-info-text);
  font-weight: 700;
}

.state-active .dot {
  background: currentColor;
  box-shadow: 0 0 0 3px var(--c-info-bg);
}

.state-failed {
  color: var(--c-error-text);
}
</style>
