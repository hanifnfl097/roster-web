<script setup lang="ts">
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { SolverAcceptResponse, SolverSuggestion } from '@/api/types'
import ViolationList from '@/shared/components/ViolationList.vue'

/** Ringkasan terima usulan: "Diterapkan N, ditolak M" dan alasan tiap penolakan (PRD 16). */
const props = defineProps<{
  result: SolverAcceptResponse | null
  suggestions: readonly SolverSuggestion[]
}>()
const visible = defineModel<boolean>('visible', { required: true })
const { t } = useI18n()

const REJECT_KEYS = {
  SLOT_TAKEN: 'solver.rejectCode.SLOT_TAKEN',
  CREW_TAKEN: 'solver.rejectCode.CREW_TAKEN',
  PAIRING_CANCELLED: 'solver.rejectCode.PAIRING_CANCELLED',
  RULE_ERROR: 'solver.rejectCode.RULE_ERROR',
} as const

const created = computed(() => props.result?.created?.length ?? 0)
const rejected = computed(() =>
  (props.result?.rejected ?? []).map((r) => ({
    ...r,
    suggestion: props.suggestions.find((s) => s.id === r.suggestionId) ?? null,
    labelKey: r.code ? REJECT_KEYS[r.code] : null,
  })),
)
const removed = computed(() => props.result?.removedAssignmentIds?.length ?? 0)
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :header="t('solver.resultTitle')"
    :style="{ width: '34rem' }"
    :breakpoints="{ '575px': '95vw' }"
  >
    <div class="body" data-testid="solver-accept-result">
      <p class="summary">
        {{ t('solver.resultSummary', { created, rejected: rejected.length }) }}
      </p>
      <p v-if="removed > 0" class="muted">{{ t('solver.resultRemoved', { n: removed }) }}</p>
      <ul v-if="rejected.length > 0" class="rejected">
        <li v-for="item in rejected" :key="item.suggestionId">
          <strong>{{ item.suggestion?.pairingCode ?? item.suggestionId }}</strong>
          <span v-if="item.labelKey">{{ t(item.labelKey) }}</span>
          <ViolationList
            v-if="item.code === 'RULE_ERROR' && item.violations?.length"
            :violations="item.violations"
          />
        </li>
      </ul>
    </div>
    <template #footer>
      <Button :label="t('solver.close')" @click="visible = false" />
    </template>
  </Dialog>
</template>

<style scoped>
.body {
  display: grid;
  gap: var(--space-3);
}

.summary {
  margin: 0;
  font-weight: 700;
}

.rejected {
  display: grid;
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.rejected li {
  display: grid;
  gap: var(--space-1);
}

.muted {
  margin: 0;
  color: var(--c-text-muted);
}
</style>
