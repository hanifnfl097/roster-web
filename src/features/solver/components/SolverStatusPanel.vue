<script setup lang="ts">
import { useIntervalFn } from '@vueuse/core'
import Button from 'primevue/button'
import Message from 'primevue/message'
import ProgressBar from 'primevue/progressbar'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import type { SolverRunResponse } from '@/api/types'
import StatusBadge from '@/shared/components/StatusBadge.vue'
import TimeText from '@/shared/components/TimeText.vue'
import { minutesToDuration, secondsBetween } from '@/shared/util/time'
import { isActiveRun, solverOutcome } from '../model/solverModel'

/**
 * Panel status run (PRD frontend 16). Lama berjalan dihitung dari startedAt sampai finishedAt;
 * selama berjalan memakai jam klien dan diberi label perkiraan (ADR 0002).
 */
const props = withDefaults(defineProps<{ run: SolverRunResponse; cancelling?: boolean }>(), {
  cancelling: false,
})
const emit = defineEmits<{ cancel: [] }>()
const { t } = useI18n()

const active = computed(() => isActiveRun(props.run.status))
const outcome = computed(() => solverOutcome(props.run))
const tick = ref(0)
const ticker = useIntervalFn(() => (tick.value += 1), 1000, { immediate: false })
const elapsed = computed(() => {
  void tick.value
  if (!props.run.startedAt) return null
  const seconds = secondsBetween(props.run.startedAt, props.run.finishedAt)
  return seconds < 60 ? t('solver.seconds', { n: seconds }) : minutesToDuration(seconds / 60)
})
watch(active, (on) => (on ? ticker.resume() : ticker.pause()), { immediate: true })
const unfillable = computed(() => props.run.stats?.unfillablePairings ?? [])
</script>

<template>
  <section class="panel" data-testid="solver-status" :aria-busy="active">
    <header class="head">
      <h2>{{ t('solver.runHeading') }}</h2>
      <StatusBadge kind="solver" :value="run.status" />
    </header>
    <dl class="facts">
      <dt>{{ t('solver.startedAt') }}</dt>
      <dd>
        <TimeText v-if="run.startedAt" :value="run.startedAt" mode="datetime" />
        <span v-else class="muted">{{ t('solver.notStarted') }}</span>
      </dd>
      <template v-if="elapsed">
        <dt>{{ t('solver.elapsed') }}</dt>
        <dd>
          {{ elapsed }}
          <span v-if="active" class="muted">{{ t('solver.estimate') }}</span>
        </dd>
      </template>
      <template v-if="!active && run.suggestionCount != null">
        <dt>{{ t('solver.suggestionCount') }}</dt>
        <dd>{{ run.suggestionCount }}</dd>
      </template>
      <template v-if="run.stats?.unfilledSlots != null">
        <dt>{{ t('solver.unfilledSlots') }}</dt>
        <dd>{{ run.stats.unfilledSlots }}</dd>
      </template>
    </dl>
    <ProgressBar v-if="active" mode="indeterminate" class="bar" :aria-label="t('solver.running')" />
    <Button
      v-if="active"
      :label="t('solver.cancel')"
      icon="pi pi-stop"
      severity="secondary"
      outlined
      size="small"
      :loading="cancelling"
      @click="emit('cancel')"
    />
    <Message v-if="outcome" :severity="outcome.tone" :closable="false" data-testid="solver-outcome">
      <strong>{{ t(outcome.titleKey) }}</strong>
      <span v-if="outcome.apiMessage" class="api">{{ outcome.apiMessage }}</span>
      <span v-if="outcome.hintKey" class="hint">{{ t(outcome.hintKey) }}</span>
    </Message>
    <section v-if="unfillable.length > 0" class="unfillable">
      <h3>{{ t('solver.unfillable', { n: unfillable.length }) }}</h3>
      <ul>
        <li v-for="pairing in unfillable" :key="pairing.pairingId ?? pairing.code">
          {{ pairing.code }}
        </li>
      </ul>
    </section>
  </section>
</template>

<style scoped>
.panel {
  display: grid;
  gap: var(--space-3);
  justify-items: start;
}

.panel > * {
  width: 100%;
}

.panel > :deep(.p-button) {
  width: auto;
}

.head {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.head h2 {
  margin: 0;
  font-size: var(--text-lg, 1.125rem);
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
}

.bar {
  height: 0.375rem;
}

.api,
.hint {
  display: block;
  margin-top: var(--space-1);
}

.unfillable h3 {
  margin: 0 0 var(--space-1);
  font-size: var(--text-sm);
}

.unfillable ul {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.unfillable li {
  padding: 0 var(--space-2);
  border-radius: var(--radius);
  background: var(--c-warning-bg);
  color: var(--c-warning-text);
  font-weight: 600;
}

.muted {
  color: var(--c-text-muted);
}
</style>
