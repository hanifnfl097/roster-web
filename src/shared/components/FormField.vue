<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    label: string
    inputId: string
    error?: string | null
    help?: string | null
    required?: boolean
  }>(),
  { error: null, help: null, required: false },
)

const errorId = computed(() => `${props.inputId}-error`)
const helpId = computed(() => `${props.inputId}-help`)
const describedBy = computed(
  () =>
    [props.error ? errorId.value : null, props.help ? helpId.value : null]
      .filter(Boolean)
      .join(' ') || undefined,
)
const controlAttrs = computed(() => ({
  id: props.inputId,
  'aria-describedby': describedBy.value,
  'aria-invalid': props.error ? true : undefined,
  'aria-required': props.required ? true : undefined,
}))
</script>

<template>
  <div class="field">
    <label :for="inputId">{{ label }}</label>
    <slot :attrs="controlAttrs" :invalid="!!error" />
    <small v-if="help" :id="helpId" class="help">{{ help }}</small>
    <small v-if="error" :id="errorId" class="field-error">{{ error }}</small>
  </div>
</template>

<style scoped>
.field {
  display: grid;
  gap: var(--space-1);
}

label {
  font-weight: 600;
}

.help {
  color: var(--c-text-muted);
}

.field-error {
  color: var(--c-error-text);
}
</style>
