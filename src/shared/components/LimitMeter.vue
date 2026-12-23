<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { meterTone } from '@/shared/util/violations'

const props = defineProps<{ used: number; limit: number; unit?: string | null }>()
const { t, n } = useI18n()

const percent = computed(() =>
  props.limit > 0 ? Math.min(100, Math.round((props.used / props.limit) * 100)) : 0,
)
const tone = computed(() => meterTone(props.used, props.limit))
const label = computed(() =>
  t('violations.meter', {
    actual: n(props.used, { maximumFractionDigits: 1 }),
    limit: n(props.limit, { maximumFractionDigits: 1 }),
    unit: props.unit ?? '',
  }).trim(),
)
</script>

<template>
  <div class="meter" :class="`tone-${tone}`">
    <div
      class="track"
      role="meter"
      :aria-valuenow="used"
      aria-valuemin="0"
      :aria-valuemax="limit"
      :aria-label="label"
    >
      <div class="fill" :style="{ width: `${percent}%` }" />
    </div>
    <span class="text tabular">{{ label }}</span>
  </div>
</template>

<style scoped>
.meter {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-xs);
  color: var(--c-text-muted);
}

.track {
  flex: 0 0 6rem;
  height: 6px;
  border-radius: 3px;
  background: var(--c-neutral-bg);
  overflow: hidden;
}

.fill {
  height: 100%;
  background: var(--c-info);
}

.tone-warn .fill {
  background: var(--c-warning);
}

.tone-over .fill {
  background: var(--c-error);
}
</style>
