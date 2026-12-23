<script setup lang="ts">
import StatusBadge from './StatusBadge.vue'

defineProps<{ severity: 'ERROR' | 'WARNING' | null | undefined }>()
</script>

<template>
  <StatusBadge kind="severity" :value="severity" />
</template>
