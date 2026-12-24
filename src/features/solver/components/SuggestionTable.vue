<script setup lang="ts">
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { SolverSuggestion, Violation } from '@/api/types'
import ViolationList from '@/shared/components/ViolationList.vue'
import { positionLabelKey } from '@/shared/util/domainLabels'
import { countSeverity, violationsForSuggestion } from '../model/solverModel'

/**
 * Usulan solver (PRD frontend 16), dipaging di klien karena kontrak mengirim semuanya sekaligus.
 * Pilihan bertahan antarhalaman; jumlah ERROR dan WARNING per usulan dicocokkan dari violations.
 */
const PAGE_SIZE = 20

const props = withDefaults(
  defineProps<{
    suggestions: readonly SolverSuggestion[]
    violations: readonly Violation[]
    crewLabel: (id: string | undefined) => string
    disabled?: boolean
    accepting?: boolean
  }>(),
  { disabled: false, accepting: false },
)
const selectedIds = defineModel<string[]>('selected', { required: true })
const emit = defineEmits<{ acceptAll: []; acceptSelected: [] }>()
const { t } = useI18n()

const rows = computed(() =>
  props.suggestions.map((suggestion) => {
    const matched = violationsForSuggestion(suggestion, props.violations)
    return { ...suggestion, matched, counts: countSeverity(matched) }
  }),
)
type Row = (typeof rows.value)[number]
const selection = computed<Row[]>({
  get: () => rows.value.filter((r) => r.id && selectedIds.value.includes(r.id)),
  set: (value) => {
    selectedIds.value = value.map((r) => r.id).filter((id): id is string => Boolean(id))
  },
})
function positionLabel(position: string | undefined): string {
  const key = positionLabelKey(position)
  return key ? t(key) : ''
}
const expanded = ref<Record<string, boolean>>({})
</script>

<template>
  <section class="suggestions" data-testid="solver-suggestions">
    <div class="toolbar">
      <span class="count" aria-live="polite">
        {{ t('solver.selectedCount', { n: selectedIds.length, total: suggestions.length }) }}
      </span>
      <div class="actions">
        <Button
          :label="t('solver.acceptSelected', { n: selectedIds.length })"
          severity="secondary"
          outlined
          :disabled="disabled || selectedIds.length === 0"
          :loading="accepting"
          @click="emit('acceptSelected')"
        />
        <Button
          :label="t('solver.acceptAll')"
          icon="pi pi-check"
          :disabled="disabled || suggestions.length === 0"
          :loading="accepting"
          @click="emit('acceptAll')"
        />
      </div>
    </div>
    <DataTable
      v-model:selection="selection"
      v-model:expanded-rows="expanded"
      :value="rows"
      data-key="id"
      :paginator="rows.length > PAGE_SIZE"
      :rows="PAGE_SIZE"
      :table-props="{ 'aria-label': t('solver.suggestionsLabel') }"
      size="small"
      striped-rows
    >
      <Column selection-mode="multiple" header-style="width: 3rem" />
      <Column expander header-style="width: 3rem" />
      <Column field="pairingCode" :header="t('solver.pairing')" />
      <Column :header="t('solver.position')">
        <template #body="{ data }">
          {{ positionLabel(data.position) }}
          <span v-if="data.slotNo" class="muted">#{{ data.slotNo }}</span>
        </template>
      </Column>
      <Column :header="t('solver.crew')">
        <template #body="{ data }">{{ crewLabel(data.crewMemberId) }}</template>
      </Column>
      <Column :header="t('solver.violations')">
        <template #body="{ data }">
          <span class="counts">
            <span v-if="data.counts.errors" class="errors">
              {{ t('solver.errorsCount', { n: data.counts.errors }) }}
            </span>
            <span v-if="data.counts.warnings" class="warnings">
              {{ t('solver.warningsCount', { n: data.counts.warnings }) }}
            </span>
            <span v-if="!data.counts.errors && !data.counts.warnings" class="muted">–</span>
          </span>
        </template>
      </Column>
      <template #expansion="{ data }">
        <ViolationList :violations="data.matched" />
      </template>
      <template #empty>{{ t('solver.noSuggestions') }}</template>
    </DataTable>
  </section>
</template>

<style scoped>
.suggestions {
  display: grid;
  gap: var(--space-3);
  min-width: 0;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.count {
  font-size: var(--text-sm);
  color: var(--c-text-muted);
}

.counts {
  display: inline-flex;
  gap: var(--space-2);
}

.errors {
  color: var(--c-error-text);
  font-weight: 600;
}

.warnings {
  color: var(--c-warning-text);
}

.muted {
  color: var(--c-text-muted);
}
</style>
