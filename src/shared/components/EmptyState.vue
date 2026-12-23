<script setup lang="ts">
withDefaults(defineProps<{ title: string; body?: string; icon?: string }>(), {
  body: undefined,
  icon: 'pi pi-inbox',
})
</script>

<template>
  <section class="empty" role="status">
    <i :class="icon" aria-hidden="true" />
    <h2>{{ title }}</h2>
    <p v-if="body">{{ body }}</p>
    <div v-if="$slots.actions" class="actions"><slot name="actions" /></div>
  </section>
</template>

<style scoped>
.empty {
  display: grid;
  justify-items: center;
  gap: var(--space-2);
  padding: var(--space-8) var(--space-4);
  text-align: center;
  color: var(--c-text-muted);
  border: 1px dashed var(--c-border);
  border-radius: var(--radius);
  background: var(--c-surface);
}

.empty i {
  font-size: var(--text-xl);
}

.empty h2 {
  font-size: var(--text-md);
  color: var(--c-text);
}

.empty p {
  margin: 0;
}
</style>
