<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { statusLabel, type StatusKind } from '@/shared/util/statusLabels'

const props = defineProps<{ kind: StatusKind; value: string | null | undefined }>()
const { t } = useI18n()
const label = computed(() => statusLabel(props.kind, props.value))
</script>

<template>
  <span class="badge" :class="`tone-${label.tone}`" :data-value="value ?? ''">
    <i :class="label.icon" aria-hidden="true" />
    <span>{{ t(label.labelKey) }}</span>
  </span>
</template>

<style scoped>
.badge {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: 0 var(--space-2);
  border-radius: var(--radius);
  font-size: var(--text-xs);
  font-weight: 600;
  line-height: 1.5rem;
  white-space: nowrap;
}

.tone-neutral {
  background: var(--c-neutral-bg);
  color: var(--c-neutral-text);
}

.tone-muted {
  background: var(--c-muted-bg);
  color: var(--c-muted-text);
  border: 1px solid var(--c-border);
}

.tone-info {
  background: var(--c-info-bg);
  color: var(--c-info-text);
}

.tone-success {
  background: var(--c-success-bg);
  color: var(--c-success-text);
}

.tone-warning {
  background: var(--c-warning-bg);
  color: var(--c-warning-text);
}

.tone-error {
  background: var(--c-error-bg);
  color: var(--c-error-text);
}
</style>
