<script setup lang="ts">
import SelectButton from 'primevue/selectbutton'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Violation } from '@/api/types'
import { groupViolations, sortViolations, type ViolationGrouping } from '@/shared/util/violations'
import ViolationItem from './ViolationItem.vue'

const props = withDefaults(
  defineProps<{
    violations: readonly Violation[]
    /** Tampilkan pilihan pengelompokan (per kru atau per kode). */
    groupable?: boolean
    interactive?: boolean
  }>(),
  { groupable: false, interactive: false },
)
const grouping = defineModel<ViolationGrouping>('grouping', { default: 'crew' })
const emit = defineEmits<{ select: [violation: Violation] }>()
const { t } = useI18n()

const options = computed(() => [
  { value: 'crew', label: t('violations.groupByCrew') },
  { value: 'code', label: t('violations.groupByCode') },
])
const groups = computed(() => groupViolations(props.violations, grouping.value))
const flat = computed(() => sortViolations(props.violations))
</script>

<template>
  <div class="violation-list">
    <p v-if="violations.length === 0" class="empty">{{ t('violations.empty') }}</p>
    <template v-else-if="groupable">
      <div class="toolbar">
        <span id="violation-grouping" class="label">{{ t('violations.groupBy') }}</span>
        <SelectButton
          v-model="grouping"
          :options="options"
          option-label="label"
          option-value="value"
          :allow-empty="false"
          aria-labelledby="violation-grouping"
        />
      </div>
      <section v-for="group in groups" :key="group.key" class="group" data-testid="violation-group">
        <h3 class="group-title">
          {{ group.title ?? t(grouping === 'crew' ? 'violations.noCrew' : 'violations.noCode') }}
          <span class="counts">{{
            t('violations.counts', { errors: group.errors, warnings: group.warnings })
          }}</span>
        </h3>
        <ViolationItem
          v-for="(violation, index) in group.items"
          :key="`${group.key}-${index}`"
          :violation="violation"
          :interactive="interactive"
          @select="emit('select', $event)"
        />
      </section>
    </template>
    <template v-else>
      <ViolationItem
        v-for="(violation, index) in flat"
        :key="index"
        :violation="violation"
        :interactive="interactive"
        @select="emit('select', $event)"
      />
    </template>
  </div>
</template>

<style scoped>
.violation-list,
.group {
  display: grid;
  gap: var(--space-2);
}

.toolbar {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.label {
  font-size: var(--text-sm);
  color: var(--c-text-muted);
}

.group-title {
  display: flex;
  gap: var(--space-2);
  align-items: baseline;
  margin: var(--space-2) 0 0;
  font-size: var(--text-sm);
}

.counts {
  font-weight: 400;
  color: var(--c-text-muted);
}

.empty {
  margin: 0;
  color: var(--c-text-muted);
}
</style>
