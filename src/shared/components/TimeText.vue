<script setup lang="ts">
import { computed } from 'vue'
import { dayOffsetWib, formatDateTime, formatTime } from '@/shared/util/time'

const props = withDefaults(
  defineProps<{
    /** Instan UTC dari API. */
    value: string
    mode?: 'time' | 'datetime'
    /** Bila diisi dan value jatuh pada hari WIB berikutnya, tampil penanda +1. */
    relativeTo?: string
  }>(),
  { mode: 'time', relativeTo: undefined },
)

const text = computed(() =>
  props.mode === 'time' ? formatTime(props.value) : formatDateTime(props.value),
)
const offset = computed(() => (props.relativeTo ? dayOffsetWib(props.relativeTo, props.value) : 0))
</script>

<template>
  <time class="tabular" :datetime="value">
    {{ text }}<sup v-if="offset > 0" class="offset">+{{ offset }}</sup>
  </time>
</template>

<style scoped>
.offset {
  margin-left: 1px;
  font-size: var(--text-xs);
  color: var(--c-text-muted);
}
</style>
