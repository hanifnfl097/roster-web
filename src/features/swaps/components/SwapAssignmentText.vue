<script setup lang="ts">
import TimeText from '@/shared/components/TimeText.vue'

/** Satu penugasan dalam tukar jadwal: kode pairing dan rentangnya dalam WIB. */
defineProps<{
  assignment: { pairingCode?: string; spanStart?: string; spanEnd?: string } | null | undefined
  emptyText: string
}>()
</script>

<template>
  <span v-if="assignment" class="assignment">
    <strong>{{ assignment.pairingCode }}</strong>
    <span v-if="assignment.spanStart && assignment.spanEnd" class="span">
      <TimeText :value="assignment.spanStart" mode="datetime" /> –
      <TimeText :value="assignment.spanEnd" mode="datetime" />
    </span>
  </span>
  <span v-else class="span">{{ emptyText }}</span>
</template>

<style scoped>
.assignment {
  display: inline-flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.span {
  color: var(--c-text-muted);
}
</style>
