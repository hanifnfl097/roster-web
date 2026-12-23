<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Violation } from '@/api/types'
import { formatDateTime } from '@/shared/util/time'
import LimitMeter from './LimitMeter.vue'
import SeverityBadge from './SeverityBadge.vue'

const props = withDefaults(defineProps<{ violation: Violation; interactive?: boolean }>(), {
  interactive: false,
})
const emit = defineEmits<{ select: [violation: Violation] }>()
const { t } = useI18n()

const hasMeter = computed(
  () => typeof props.violation.actual === 'number' && typeof props.violation.limit === 'number',
)
const windowText = computed(() => {
  const { windowStart, windowEnd } = props.violation
  if (!windowStart || !windowEnd) return null
  return t('violations.window', {
    start: formatDateTime(windowStart),
    end: formatDateTime(windowEnd),
  })
})
</script>

<template>
  <article class="violation" :class="{ interactive }" data-testid="violation-item">
    <header class="head">
      <SeverityBadge :severity="violation.severity" />
      <!-- Pesan dari backend apa adanya (PRD frontend 12). -->
      <p class="message">{{ violation.message }}</p>
    </header>
    <p class="meta">
      <span v-if="violation.crew">
        {{ violation.crew.fullName }} <span class="muted">({{ violation.crew.employeeNo }})</span>
      </span>
      <span v-if="violation.ruleId" class="muted">{{
        t('violations.rule', { rule: violation.ruleId })
      }}</span>
      <code class="code">{{ violation.code }}</code>
    </p>
    <p v-if="windowText" class="meta muted">{{ windowText }}</p>
    <LimitMeter
      v-if="hasMeter"
      :used="violation.actual as number"
      :limit="violation.limit as number"
      :unit="violation.unit"
    />
    <button
      v-if="interactive && (violation.pairingIds?.length ?? 0) > 0"
      type="button"
      class="open"
      @click="emit('select', violation)"
    >
      {{ t('violations.openPairing') }}
    </button>
  </article>
</template>

<style scoped>
.violation {
  display: grid;
  gap: var(--space-1);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--c-border);
  border-radius: var(--radius);
  background: var(--c-surface);
}

.head {
  display: flex;
  gap: var(--space-2);
  align-items: flex-start;
}

.message {
  margin: 0;
  font-weight: 500;
}

.meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: 0;
  font-size: var(--text-sm);
}

.muted {
  color: var(--c-text-muted);
}

.code {
  font-size: var(--text-xs);
  color: var(--c-text-muted);
}

.open {
  justify-self: start;
  padding: 0;
  border: 0;
  background: none;
  color: var(--c-primary);
  font: inherit;
  font-size: var(--text-sm);
  text-decoration: underline;
  cursor: pointer;
}
</style>
