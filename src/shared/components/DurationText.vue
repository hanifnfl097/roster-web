<script setup lang="ts">
import { computed } from 'vue'
import { minutesToDuration } from '@/shared/util/time'

const props = defineProps<{ minutes: number }>()

const text = computed(() => minutesToDuration(props.minutes))
const machine = computed(() => {
  const total = Math.abs(Math.round(props.minutes))
  return `PT${Math.floor(total / 60)}H${total % 60}M`
})
</script>

<template>
  <time class="tabular" :datetime="machine">{{ text }}</time>
</template>
