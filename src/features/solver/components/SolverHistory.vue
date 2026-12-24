<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { SolverRunResponse } from '@/api/types'
import StatusBadge from '@/shared/components/StatusBadge.vue'
import TimeText from '@/shared/components/TimeText.vue'

/** Riwayat run periode ini, terbaru dulu; membuka kembali hasil run lama (PRD frontend 16). */
defineProps<{ runs: readonly SolverRunResponse[]; currentId: string | null }>()
const emit = defineEmits<{ open: [id: string] }>()
const { t } = useI18n()
</script>

<template>
  <section class="history" data-testid="solver-history">
    <h2>{{ t('solver.history') }}</h2>
    <p v-if="runs.length === 0" class="muted">{{ t('solver.historyEmpty') }}</p>
    <ol v-else class="runs">
      <li v-for="run in runs" :key="run.id">
        <button
          type="button"
          class="run"
          :aria-current="run.id === currentId ? 'true' : undefined"
          @click="run.id && emit('open', run.id)"
        >
          <StatusBadge kind="solver" :value="run.status" />
          <TimeText v-if="run.createdAt" :value="run.createdAt" mode="datetime" />
          <span v-if="run.suggestionCount != null" class="muted">
            {{ t('solver.historySuggestions', { n: run.suggestionCount }) }}
          </span>
        </button>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.history {
  display: grid;
  gap: var(--space-2);
}

.history h2 {
  margin: 0;
  font-size: var(--text-base, 1rem);
}

.runs {
  display: grid;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}

.run {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  width: 100%;
  padding: var(--space-2);
  border: 1px solid var(--c-border);
  border-radius: var(--radius);
  background: var(--c-surface);
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.run[aria-current='true'] {
  border-color: var(--c-primary);
  box-shadow: inset 3px 0 0 var(--c-primary);
}

.muted {
  margin: 0;
  color: var(--c-text-muted);
  font-size: var(--text-sm);
}
</style>
