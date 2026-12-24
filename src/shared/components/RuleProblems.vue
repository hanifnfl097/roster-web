<script setup lang="ts">
import type { ApiViolation } from '@/api/errors'
import ViolationList from './ViolationList.vue'

/**
 * Penolakan 422 yang memuat aturan dan pelanggaran (mis. PAIRING_INVALID, PRD frontend 13):
 * pesan API, daftar bernomor dari details[], dan ViolationList dari violations[], apa adanya.
 */
defineProps<{ message: string; rules: readonly string[]; violations: readonly ApiViolation[] }>()
</script>

<template>
  <div class="problem" role="alert" data-testid="rule-problems">
    <p class="message">{{ message }}</p>
    <ol v-if="rules.length > 0" class="rules">
      <li v-for="rule in rules" :key="rule">{{ rule }}</li>
    </ol>
    <ViolationList v-if="violations.length > 0" :violations="violations" />
  </div>
</template>

<style scoped>
.problem {
  display: grid;
  gap: var(--space-2);
  padding: var(--space-3);
  border-radius: var(--radius);
  background: var(--c-error-bg);
  color: var(--c-error-text);
}

.message,
.rules {
  margin: 0;
}

.message {
  font-weight: 600;
}
</style>
