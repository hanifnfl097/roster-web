<script setup lang="ts">
import Button from 'primevue/button'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { ApiError } from '@/api/errors'
import { describeError } from '@/shared/util/describeError'

const props = withDefaults(defineProps<{ error: unknown; retryable?: boolean }>(), {
  retryable: true,
})
const emit = defineEmits<{ retry: [] }>()
const { t } = useI18n()

const apiError = computed(() => (props.error instanceof ApiError ? props.error : null))

const message = computed(() => {
  const error = apiError.value
  if (!error) return t('errors.unexpected')
  const presentation = describeError(error)
  switch (presentation.kind) {
    case 'unavailable':
    case 'rate-limited':
    case 'forbidden':
      return t(presentation.messageKey)
    case 'toast':
      return presentation.message ?? t(presentation.messageKey ?? 'errors.generic')
    case 'not-found':
      return t('pages.notFoundBody')
    default:
      return error.message || t('errors.generic')
  }
})
const requestId = computed(() => apiError.value?.requestId ?? null)
</script>

<template>
  <section class="error" role="alert">
    <i class="pi pi-exclamation-circle" aria-hidden="true" />
    <p class="message">{{ message }}</p>
    <p v-if="requestId" class="request-id">
      {{ t('common.requestId', { id: requestId }) }}
    </p>
    <Button
      v-if="retryable"
      :label="t('common.retry')"
      icon="pi pi-refresh"
      size="small"
      @click="emit('retry')"
    />
  </section>
</template>

<style scoped>
.error {
  display: grid;
  justify-items: center;
  gap: var(--space-2);
  padding: var(--space-6) var(--space-4);
  text-align: center;
  border: 1px solid var(--c-error);
  border-radius: var(--radius);
  background: var(--c-error-bg);
  color: var(--c-error-text);
}

.error i {
  font-size: var(--text-xl);
}

.message {
  margin: 0;
  font-weight: 600;
}

.request-id {
  margin: 0;
  font-size: var(--text-xs);
  user-select: all;
}
</style>
