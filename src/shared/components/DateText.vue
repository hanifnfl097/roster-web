<script setup lang="ts">
import { computed } from 'vue'
import { formatDate, formatDay, formatMonth, toWibDate } from '@/shared/util/time'

const props = withDefaults(
  defineProps<{
    /** Tanggal murni YYYY-MM-DD atau instan UTC. */
    value: string
    format?: 'date' | 'day' | 'month'
  }>(),
  { format: 'date' },
)

const text = computed(() => {
  if (props.format === 'day') return formatDay(props.value)
  if (props.format === 'month') return formatMonth(props.value)
  return formatDate(props.value)
})
const machine = computed(() => toWibDate(props.value))
</script>

<template>
  <time :datetime="machine">{{ text }}</time>
</template>
